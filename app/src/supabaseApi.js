import {supabase,rpc,unwrap,userInfo} from './supabase.js'
import {cleanLineup,cleanId,migrateCommunity} from './community.js'
import {validateData,statistics,AGENTS,ACTIVE,benchOf} from './data.js'
import {achievementCount,mainsOf} from './achievements.js'
const bucket=()=>supabase.storage.from('ascension-media')
const current=async()=>{const {session}=unwrap(await supabase.auth.getSession());return session?.user||null}
const required=async()=>{const user=await current();if(!user)throw Error('Войди в аккаунт');return user}
export async function api(path,options={}){
 const [route,query='']=path.split('?'),[area,id,action,mediaId]=route.split('/'),method=options.method||'GET'
 const body=typeof options.body==='string'?JSON.parse(options.body):null
 if(area==='session'){const u=await current();if(!u)return {user:null,configured:true};const access=await rpc('ascension_access');if(access.banned)throw Error('Аккаунт заблокирован');return {user:{...userInfo(u),role:access.role},configured:true,admin:['owner','moderator'].includes(access.role)}}
 if(area==='auth'){unwrap(await supabase.auth.signOut({scope:id==='logout-all'?'global':'local'}));return {ok:true}}
 if(area==='snapshot'){
  const u=await required()
  if(method==='GET'){const row=unwrap(await supabase.from('ascension_snapshots').select('revision,snapshot,updated_at').eq('user_id',u.id).maybeSingle());return {revision:row?.revision||0,snapshot:row?.snapshot||null}}
  const data=migrateCommunity(validateData(body.snapshot.data)),prefs=body.snapshot.prefs
  const s=statistics(data,AGENTS.map(a=>a.name),ACTIVE)
  return rpc('ascension_save_snapshot',{p_user:body.userId,p_revision:body.revision,p_snapshot:{data,prefs},p_stats:{percent:s.percent,points:s.points,average:s.average,achievements:achievementCount(data),bench:benchOf(data)},p_mains:mainsOf(data)})
 }
 if(area==='media'&&method==='PUT'){
  const u=await required(),key=u.id+'/'+cleanId(id),b=options.body
  const result=await bucket().upload(key,b,{contentType:b.type,upsert:false})
  if(result.error){
   if(String(result.error.statusCode)!=='409'&&!/already exists|duplicate/i.test(result.error.message))throw result.error
   const old=unwrap(await bucket().download(key)),a=new Uint8Array(await old.arrayBuffer()),z=new Uint8Array(await b.arrayBuffer())
   if(a.length!==z.length||!a.every((v,i)=>v===z[i]))throw Error('Конфликт медиафайла')
  }
  return {ok:true}
 }
 if(area==='collections'){
  await required()
  const q=new URLSearchParams(query)
  if(!id&&method==='POST')return rpc('ascension_collection_publish',{p_local_id:cleanId(body.collection.id),p_title:body.collection.title,p_lineups:body.lineups.map(cleanLineup),p_author:body.author||'Игрок Ascension'})
  if(!id||id==='mine')return rpc('ascension_collection_feed',{p_query:q.get('q')||'',p_page:Number(q.get('page'))||0,p_mine:id==='mine'})
  if(method==='DELETE')return rpc('ascension_collection_unpublish',{p_id:id})
  return rpc('ascension_collection_detail',{p_id:id})
 }
 if(area==='workshop'){
  await required()
  if(!id&&method==='POST')return rpc('ascension_publish',{p_lineup:cleanLineup(body.lineup),p_author:body.author||'Игрок Ascension'})
  if(!id)return rpc('ascension_feed',{p_filter:Object.fromEntries(new URLSearchParams(query))})
  if(id==='mine')return rpc('ascension_mine')
  if(method==='DELETE')return rpc('ascension_unpublish',{p_id:id})
  if(action==='like')return rpc('ascension_like',{p_id:id})
  if(action==='report')return rpc('ascension_report',{p_id:id,p_reason:body.reason})
  if(!action)return rpc('ascension_detail',{p_id:id})
 }
 if(area==='profiles'&&id)return rpc('ascension_profile',{p_id:id})
 if(area==='admin'&&id==='list'){const q=new URLSearchParams(query);return rpc('ascension_admin_list',{p_query:q.get('q')||'',p_page:Number(q.get('page'))||0})}
 if(area==='admin'&&method==='POST'){if(id==='ban')return rpc('ascension_admin_ban',{p_id:body.id,p_email:body.email,p_reason:body.reason});if(id==='unban')return rpc('ascension_admin_unban',{p_id:body.id});if(id==='unban-email')return rpc('ascension_admin_unban_email',{p_email:body.email});if(id==='remove')return rpc('ascension_admin_remove',{p_id:body.id,p_reason:body.reason})}
 if(area==='admin'&&id==='reports')return rpc('ascension_reports')
 if(area==='admin'&&id==='lineups'&&mediaId==='hide')return rpc('ascension_hide',{p_id:action})
 throw Error('Неизвестный запрос')
}
export async function downloadRemote(path){
 const [area,id,action,mediaId]=path.replace(/^\/api\//,'').split('/')
 let key
 if(area==='media')key=(await required()).id+'/'+cleanId(id)
 else if(area==='workshop'&&action==='media')key=await rpc('ascension_media_path',{p_id:id,p_media:mediaId})
 else if(area==='profiles'&&action==='avatar')key=await rpc('ascension_avatar_path',{p_id:id})
 else throw Error('Неизвестный медиафайл')
 return unwrap(await bucket().download(key))
}


