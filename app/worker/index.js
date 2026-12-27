import {validateData,statistics,AGENTS,ACTIVE} from '../src/data.js'
import {mainsOf,achievementCount} from '../src/achievements.js'
import {migrateCommunity,cleanLineup,cleanMedia,cleanId,cleanText,allMedia,MAX_IMAGE,MAX_VIDEO,MEDIA_TYPES} from '../src/community.js'
import {inspectFile} from '../src/media.js'
const j=(obj,status=200,extra={})=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}})
const fail=(status,message)=>{throw Object.assign(Error(message),{status})}
const query=(e,q,...args)=>e.DB.prepare(q).bind(...args)
const one=(e,q,...args)=>query(e,q,...args).first()
const rows=async(e,q,...args)=>(await query(e,q,...args).all()).results
const run=(e,q,...args)=>query(e,q,...args).run()
const stamp=()=>Date.now(), iso=()=>new Date().toISOString()
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)))
const digest=async v=>b64(await crypto.subtle.digest('SHA-256',typeof v==='string'?new TextEncoder().encode(v):v))
const cookie=(r,name)=>r.headers.get('Cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)
const sessionName='__Host-ascension_session', stateName='__Host-ascension_oauth'
const setCookie=(name,token,age)=>name+'='+token+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax'
const configured=e=>!!(e.DB&&e.MEDIA&&e.GOOGLE_CLIENT_ID&&!e.GOOGLE_CLIENT_ID.startsWith('REPLACE_')&&e.GOOGLE_CLIENT_SECRET&&e.APP_ORIGIN)
const admin=(e,u)=>!!u&&(e.ADMIN_USER_IDS||'').split(',').map(s=>s.trim()).includes(u.id)
async function body(r,max=2*1024*1024){
 if(Number(r.headers.get('Content-Length'))>max)fail(413,'Файл или запрос слишком большой')
 if(!r.body)return new Uint8Array()
 const reader=r.body.getReader(),chunks=[];let size=0
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();fail(413,'Файл или запрос слишком большой')}chunks.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}return bytes
}
async function jsonBody(r,max){try{return JSON.parse(new TextDecoder().decode(await body(r,max)))}catch(e){if(e.status)throw e;fail(400,'Некорректный JSON')}}
async function rate(e,key,limit,seconds=60){
 const bucket=Math.floor(stamp()/(seconds*1000)), k=key+':'+bucket
 const row=await one(e,'INSERT INTO rate_limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count',k,(bucket+2)*seconds*1000)
 if(row.count===1&&Math.random()<0.03)await run(e,'DELETE FROM rate_limits WHERE expires<?',stamp())
 if(row.count>limit)fail(429,'Слишком много запросов. Попробуй позже.')
}
async function user(e,r){
 const token=cookie(r,sessionName)
 if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return null
 const u=await one(e,'SELECT u.id,u.nickname,u.created_at as createdAt FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires>?',await digest(token),stamp())
 return u||null
}
const requireUser=u=>{if(!u)fail(401,'Войди в аккаунт');return u}
const valid=(fn)=>{try{return fn()}catch(e){fail(400,e.message)}}
async function oauth(e,r,url){
 if(!configured(e))fail(503,'Авторизация пока не настроена')
 const origin=e.APP_ORIGIN.replace(/\/$/,'')
 if(url.origin!==origin)fail(400,'Используй основной адрес Ascension')
 const redirect=origin+'/api/auth/callback'
 if(url.pathname.endsWith('/start')){
  await rate(e,'oauth:'+await digest(r.headers.get('CF-Connecting-IP')||'unknown'),20,600)
  const state=random(),verifier=random()
  await run(e,'DELETE FROM oauth_states WHERE expires<?',stamp())
  await run(e,'INSERT INTO oauth_states VALUES(?,?,?)',await digest(state),verifier,stamp()+600000)
  const q=new URLSearchParams({client_id:e.GOOGLE_CLIENT_ID,redirect_uri:redirect,response_type:'code',scope:'openid profile',state,code_challenge:await digest(verifier),code_challenge_method:'S256',prompt:'select_account'})
  return new Response(null,{status:302,headers:{Location:'https://accounts.google.com/o/oauth2/v2/auth?'+q,'Set-Cookie':setCookie(stateName,state,600),'Cache-Control':'no-store'}})
 }
 const state=url.searchParams.get('state'),code=url.searchParams.get('code')
 if(!state||!code||state!==cookie(r,stateName))fail(400,'Сессия входа истекла. Начни вход заново.')
 const row=await one(e,'DELETE FROM oauth_states WHERE state_hash=? AND expires>? RETURNING verifier',await digest(state),stamp())
 if(!row)fail(400,'Сессия входа истекла')
 const token=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code,client_id:e.GOOGLE_CLIENT_ID,client_secret:e.GOOGLE_CLIENT_SECRET,redirect_uri:redirect,grant_type:'authorization_code',code_verifier:row.verifier})})
 if(!token.ok)fail(400,'Google не подтвердил вход')
 const t=await token.json()
 if(!t.access_token)fail(400,'Не получен токен Google')
 const profile=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+t.access_token}})
 if(!profile.ok)fail(400,'Не удалось получить профиль Google')
 const p=await profile.json()
 if(typeof p.sub!=='string'||!p.sub||p.sub.length>255)fail(400,'Некорректный профиль Google')
 // Do not automatically publish real Google names.
 await run(e,'INSERT INTO users VALUES(?,?,?,?) ON CONFLICT(google_sub) DO NOTHING',crypto.randomUUID(),p.sub,'Игрок Ascension',iso())
 const u=await one(e,'SELECT id FROM users WHERE google_sub=?',p.sub)
 const old=cookie(r,sessionName)
 if(old)await run(e,'DELETE FROM sessions WHERE token_hash=?',await digest(old))
 const session=random()
 await run(e,'DELETE FROM sessions WHERE expires<?',stamp())
 await run(e,'INSERT INTO sessions VALUES(?,?,?)',await digest(session),u.id,stamp()+30*86400000)
 const headers=new Headers({Location:origin+'/#profile','Cache-Control':'no-store'})
 headers.append('Set-Cookie',setCookie(stateName,'',0));headers.append('Set-Cookie',setCookie(sessionName,session,30*86400))
 return new Response(null,{status:302,headers})
}
async function checkRefs(e,u,refs){
 for(const m of refs){const row=await one(e,'SELECT type,size,name FROM media WHERE user_id=? AND id=?',u.id,m.id);if(!row||row.type!==m.type||row.size!==m.size||row.name!==m.name)fail(400,'Медиа не загружено: '+m.name)}
}
async function sendMedia(e,r,owner,id){
 const m=await one(e,'SELECT type,size FROM media WHERE user_id=? AND id=?',owner,id)
 if(!m)fail(404,'Файл не найден')
 let start=0,end=m.size-1,partial=false
 const range=r.headers.get('Range')
 if(range){const match=/^bytes=(\d*)-(\d*)$/.exec(range);if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+m.size}})
 if(match[1]){start=Number(match[1]);end=match[2]?Math.min(Number(match[2]),end):end}else start=Math.max(0,m.size-Number(match[2]))
 if(start>end||start<0||!Number.isSafeInteger(start)||!Number.isSafeInteger(end))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+m.size}});partial=true}
 const obj=await e.MEDIA.get(owner+'/'+id,partial?{range:{offset:start,length:end-start+1}}:undefined)
 if(!obj)fail(404,'Файл не найден')
 const headers={'Content-Type':m.type,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Content-Disposition':'inline'}
 if(partial)headers['Content-Range']='bytes '+start+'-'+end+'/'+m.size
 return new Response(obj.body,{status:partial?206:200,headers})
}
async function upload(e,r,u,id){
 await rate(e,'upload:'+u.id,300,3600)
 const type=r.headers.get('Content-Type'),max=type?.startsWith('video/')?MAX_VIDEO:MAX_IMAGE
 if(!MEDIA_TYPES.includes(type))fail(415,'Неподдерживаемый тип медиа')
 const bytes=await body(r,max),name=valid(()=>decodeURIComponent(r.headers.get('X-Media-Name')||'file'))
 const m=valid(()=>cleanMedia({id,type,size:bytes.length,name}))
 try{await inspectFile(new Blob([bytes],{type}))}catch(err){fail(400,err.message)}
 const hash=await digest(bytes)
 const old=await one(e,'SELECT digest,type,size,name FROM media WHERE user_id=? AND id=?',u.id,id)
 if(old){if(old.digest!==hash||old.name!==name||old.type!==type)fail(409,'Конфликт медиа ID');if(!await e.MEDIA.get(u.id+'/'+id))await e.MEDIA.put(u.id+'/'+id,bytes,{httpMetadata:{contentType:type}});return j({ok:true})}
 // D1 reserves each immutable media ID before uploading its object.
 const quota=await one(e,'SELECT COUNT(*) AS n,COALESCE(SUM(size),0) AS size FROM media WHERE user_id=?',u.id)
 if(quota.n>=500||quota.size+bytes.length>500*1024*1024)fail(413,'Достигнут лимит медиа аккаунта')
 const reservation=await run(e,'INSERT INTO media SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM media WHERE user_id=?)<500 AND (SELECT COALESCE(SUM(size),0) FROM media WHERE user_id=?)+?<=? ON CONFLICT(user_id,id) DO NOTHING',u.id,id,m.type,m.size,m.name,hash,u.id,u.id,m.size,500*1024*1024)
 if(!reservation.meta.changes)fail(409,'Файл изменился или превышена квота')
 try{await e.MEDIA.put(u.id+'/'+id,bytes,{httpMetadata:{contentType:type}})}catch(err){await run(e,'DELETE FROM media WHERE user_id=? AND id=? AND digest=?',u.id,id,hash);throw err}
 return j({ok:true})
}
const publicSelect="SELECT l.*, l.owner_id AS authorId, (SELECT COUNT(*) FROM lineup_likes k WHERE k.lineup_id=l.id) AS likes, COALESCE(json_extract(s.json,'$.data.community.profile.public'),1) AS profilePublic FROM lineups l LEFT JOIN snapshots s ON s.user_id=l.owner_id"
const publicRow=r=>{const raw=r.profilePublic;const profilePublic=raw===true||raw===1||raw==='1'||raw==='true'||raw==null;return {...JSON.parse(r.payload),publicId:r.id,author:r.author,authorId:profilePublic?(r.authorId??r.owner_id??null):null,profilePublic,likes:Number(r.likes)||0,publishedAt:r.published_at}}
async function snapshot(e,r,u){
 const row=await one(e,'SELECT rev,json,updated_at FROM snapshots WHERE user_id=?',u.id)
 if(r.method==='GET')return j({revision:row?.rev||0,snapshot:row?JSON.parse(row.json):null,updatedAt:row?.updated_at||null})
 if(r.method!=='PUT')fail(405,'Метод не поддерживается')
 const b=await jsonBody(r),rev=b?.revision
 if(!Number.isSafeInteger(rev)||rev<0)fail(400,'Неверная ревизия')
 if((row?.rev||0)!==rev)fail(409,'Облачная копия изменилась')
 const data=valid(()=>migrateCommunity(validateData(b.snapshot?.data))),p=b.snapshot?.prefs
 if(!p||![0,1,2,3].includes(p.quality)||typeof p.quiet!=='boolean'||typeof p.monitor!=='boolean')fail(400,'Некорректные настройки')
 await checkRefs(e,u,valid(()=>allMedia(data)))
 const packed=JSON.stringify({data,prefs:{quality:p.quality,quiet:p.quiet,monitor:p.monitor}})
 const res=rev===0?await run(e,'INSERT INTO snapshots VALUES(?,1,?,?) ON CONFLICT(user_id) DO NOTHING',u.id,packed,iso()):await run(e,'UPDATE snapshots SET rev=rev+1,json=?,updated_at=? WHERE user_id=? AND rev=?',packed,iso(),u.id,rev)
 if(!res.meta.changes)fail(409,'Облачная копия изменилась')
 return j({revision:rev+1})
}
async function workshop(e,r,u,url,parts){
 const id=parts[1],action=parts[2]
 if(!id&&r.method==='GET'){
  const f=url.searchParams,w=['l.hidden=0'],args=[]
  for(const key of ['agent','map','side','difficulty'])if(f.get(key)){w.push('l.'+key+'=?');args.push(f.get(key).slice(0,100))}
  for(const key of ['site','ability','search']){const q=f.get(key==='search'?'q':key)?.trim().toLowerCase();if(q){w.push('instr(l.'+key+',?)>0');args.push(q.slice(0,200))}}
  const page=Math.min(10000,Math.max(0,parseInt(f.get('page'))||0)),where=' WHERE '+w.join(' AND ')
  const total=await one(e,'SELECT COUNT(*) AS n FROM lineups l'+where,...args)
  const results=await rows(e,publicSelect+where+' ORDER BY '+(f.get('sort')==='Популярные'?'likes DESC, ':'')+'l.published_at DESC,l.id LIMIT 24 OFFSET ?',...args,page*24)
  return j({items:results.map(publicRow),total:total.n})
 }
 if(!id&&r.method==='POST'){
  requireUser(u);await rate(e,'publish:'+u.id,15,3600)
  const b=await jsonBody(r),l=valid(()=>cleanLineup(b.lineup))
  if(l.origin)fail(400,'Импортированные раскидки нельзя перепубликовать')
  await checkRefs(e,u,l.media)
  const existing=await one(e,'SELECT id,hidden FROM lineups WHERE owner_id=? AND local_id=?',u.id,l.id)
  if(existing?.hidden)fail(403,'Публикация скрыта модератором')
  if(!existing){const n=await one(e,'SELECT COUNT(*) AS n FROM lineups WHERE owner_id=?',u.id);if(n.n>=500)fail(413,'Достигнут лимит публикаций')}
  const publicId=existing?.id||crypto.randomUUID(),author=valid(()=>cleanText(b.author||u.nickname,60,'автор',true)),t=iso()
  const payload=JSON.stringify({...l,origin:null,favorite:false})
  const search=[l.title,l.description,l.steps,l.purpose,...l.tags].join(' ').toLowerCase()
  const operations=[query(e,'INSERT INTO lineups(id,owner_id,local_id,payload,author,agent,map,side,site,ability,difficulty,search,published_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(owner_id,local_id) DO UPDATE SET payload=excluded.payload,author=excluded.author,agent=excluded.agent,map=excluded.map,side=excluded.side,site=excluded.site,ability=excluded.ability,difficulty=excluded.difficulty,search=excluded.search,updated_at=excluded.updated_at WHERE lineups.hidden=0',publicId,u.id,l.id,payload,author,l.agent,l.map,l.side,l.site.toLowerCase(),l.ability.toLowerCase(),l.difficulty,search,t,t),query(e,'DELETE FROM lineup_media WHERE lineup_id=?',publicId),...l.media.map(m=>query(e,'INSERT INTO lineup_media VALUES(?,?)',publicId,m.id))]
  await e.DB.batch(operations)
  return j({publicId})
 }
 if(id==='mine'&&r.method==='GET'){requireUser(u);return j({items:await rows(e,'SELECT id AS publicId,local_id AS localId,hidden FROM lineups WHERE owner_id=?',u.id)})}
 valid(()=>cleanId(id))
 const row=await one(e,'SELECT * FROM lineups WHERE id=?',id)
 if(!row)fail(404,'Публикация не найдена')
 if(!action&&r.method==='DELETE'){requireUser(u);if(row.owner_id!==u.id)fail(403,'Нет доступа');if(row.hidden)fail(403,'Публикация скрыта модератором');await run(e,'DELETE FROM lineups WHERE id=? AND owner_id=?',id,u.id);return j({ok:true})}
 if(row.hidden)fail(404,'Публикация не найдена')
 if(action==='media'&&r.method==='GET'&&parts[3]){const m=valid(()=>cleanId(parts[3]));if(!await one(e,'SELECT 1 FROM lineup_media WHERE lineup_id=? AND media_id=?',id,m))fail(404,'Файл не найден');return sendMedia(e,r,row.owner_id,m)}
 if(!action&&r.method==='GET')return j(publicRow(await one(e,publicSelect+' WHERE l.id=? AND l.hidden=0',id)))
 requireUser(u)
 if(action==='like'&&r.method==='POST'){await rate(e,'like:'+u.id,60);const existing=await one(e,'SELECT 1 FROM lineup_likes WHERE lineup_id=? AND user_id=?',id,u.id);if(existing)await run(e,'DELETE FROM lineup_likes WHERE lineup_id=? AND user_id=?',id,u.id);else await run(e,'INSERT OR IGNORE INTO lineup_likes VALUES(?,?)',id,u.id);return j({liked:!existing})}
 if(action==='report'&&r.method==='POST'){await rate(e,'report:'+u.id,15,3600);const b=await jsonBody(r,2048),reason=valid(()=>cleanText(b.reason,500,'причина',true));await run(e,'INSERT INTO lineup_reports VALUES(?,?,?,?) ON CONFLICT(lineup_id,user_id) DO UPDATE SET reason=excluded.reason,created_at=excluded.created_at',id,u.id,reason,iso());return j({ok:true})}
 fail(404,'Адрес не найден')
}
async function profile(e,r,id,action){
 const row=await one(e,'SELECT s.json,u.created_at FROM snapshots s JOIN users u ON u.id=s.user_id WHERE u.id=?',id)
 if(!row)fail(404,'Профиль закрыт или не существует')
 const d=JSON.parse(row.json).data,c=d.community||{},profile=c.profile||{nickname:'',bio:'',public:true,avatar:null,riotId:''}
 if(profile.public===false)fail(404,'Профиль закрыт или не существует')
 if(action==='avatar'){if(!profile.avatar)fail(404,'Нет аватара');return sendMedia(e,r,id,profile.avatar.id)}
 const lineups=await rows(e,'SELECT id AS publicId,local_id AS localId,json_extract(payload,\'$.title\') AS title FROM lineups WHERE owner_id=? AND hidden=0',id)
 const collections=(c.collections||[]).filter(x=>x.public).map(x=>({id:x.id,title:x.title,items:x.items.filter(i=>lineups.some(l=>l.localId===i))}))
 const s=statistics(d,AGENTS.map(a=>a.name),ACTIVE)
 return j({profile,createdAt:row.created_at,mains:mainsOf(d),stats:{percent:s.percent,points:s.points,average:s.average,achievements:achievementCount(d)},collections,lineups})
}
export default {async fetch(r,e){
 const url=new URL(r.url)
 if(!url.pathname.startsWith('/api/'))return e.ASSETS.fetch(r)
 try{
  const path=url.pathname.slice(5).split('/'),method=r.method
  if(!['GET','POST','PUT','DELETE'].includes(method))fail(405,'Метод не поддерживается')
  if(method!=='GET'&&r.headers.get('Origin')!==url.origin)fail(403,'Неверный источник запроса')
  if(path[0]==='session'&&method==='GET'){
   const u=configured(e)?await user(e,r):null;return j({configured:configured(e),user:u,admin:admin(e,u)})
  }
  if(!configured(e))fail(503,'Облако пока не настроено владельцем')
  if(e.APP_ORIGIN.replace(/\/$/,'')!==url.origin)fail(400,'Используй основной адрес Ascension')
  if(path[0]==='auth'&&method==='GET'&&['start','callback'].includes(path[1]))return await oauth(e,r,url)
  const u=await user(e,r)
  if(method==='GET'&&['workshop','profiles'].includes(path[0]))await rate(e,'read:'+await digest(r.headers.get('CF-Connecting-IP')||'unknown'),600)
  if(method!=='GET')await rate(e,'write:'+(u?.id||await digest(r.headers.get('CF-Connecting-IP')||'unknown')),180)
  if(path[0]==='auth'&&path[1]==='logout'&&method==='POST'){
   const token=cookie(r,sessionName);if(token)await run(e,'DELETE FROM sessions WHERE token_hash=?',await digest(token))
   return j({ok:true},200,{'Set-Cookie':setCookie(sessionName,'',0)})
  }
  if(path[0]==='auth'&&path[1]==='logout-all'&&method==='POST'){
   requireUser(u);await run(e,'DELETE FROM sessions WHERE user_id=?',u.id)
   return j({ok:true},200,{'Set-Cookie':setCookie(sessionName,'',0)})
  }
  if(path[0]==='auth'&&path[1]==='sessions'&&method==='GET'){
   requireUser(u);const n=await one(e,'SELECT COUNT(*) AS n FROM sessions WHERE user_id=? AND expires>?',u.id,stamp());return j({count:n.n})
  }
  if(path[0]==='snapshot')return await snapshot(e,r,requireUser(u))
  if(path[0]==='media'&&path[1]){requireUser(u);const id=valid(()=>cleanId(path[1]));if(method==='PUT')return await upload(e,r,u,id);if(method==='GET')return await sendMedia(e,r,u.id,id)}
  if(path[0]==='workshop')return await workshop(e,r,u,url,path)
  if(path[0]==='profiles'&&method==='GET'&&path[1])return await profile(e,r,valid(()=>cleanId(path[1])),path[2])
  if(path[0]==='admin'){if(!admin(e,u))fail(403,'Нет доступа')
   if(path[1]==='reports'&&method==='GET')return j({items:await rows(e,"SELECT r.lineup_id AS id,r.reason,r.created_at,l.author,l.hidden,json_extract(l.payload,'$.title') AS title FROM lineup_reports r JOIN lineups l ON l.id=r.lineup_id ORDER BY r.created_at DESC LIMIT 100")})
   if(path[1]==='lineups'&&path[3]==='hide'&&method==='POST'){await run(e,'UPDATE lineups SET hidden=1 WHERE id=?',valid(()=>cleanId(path[2])));return j({ok:true})}
  }
  fail(404,'Адрес не найден')
 }catch(err){if(!err.status)console.error('API error:',err.message);return j({error:err.status?err.message:'Ошибка сервера. Локальные данные сохранены.'},err.status||500)}
}}
