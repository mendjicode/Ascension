import React,{useEffect,useRef,useState} from 'react'
import {Folder,Globe,Lock,Download,ArrowLeft,ArrowUpRight} from 'lucide-react'
import {api,json,uploadMedia,downloadRemote} from './cloud.js'
import {mediaGet,mediaPut,inspectFile} from './media.js'
import {uid} from './community.js'
import {collectPublication} from './collectionLogic.js'

export async function publishCollection(collection,c,author){
 const lineups=collection.items.map(id=>c.lineups.find(l=>l.id===id)).filter(Boolean)
 if(!lineups.length||lineups.length>50)throw Error('Для публикации выбери от 1 до 50 раскидок')
 if(collection.origin||lineups.some(l=>l.origin))throw Error('Можно публиковать только свои оригинальные раскидки')
 for(const m of new Map(lineups.flatMap(l=>l.media).map(m=>[m.id,m])).values())await uploadMedia(m)
 return api('collections',json('POST',{collection,lineups,author}))
}
async function loadMedia(l,m,original){
 const id=original?m.id:uid(),existing=original?await mediaGet(id):null
 const blob=await downloadRemote('/api/workshop/'+l.publicId+'/media/'+m.id)
 if(blob.type!==m.type||blob.size!==m.size)throw Error('Повреждён файл '+m.name)
 await inspectFile(blob)
 if(existing){
  const a=new Uint8Array(await existing.arrayBuffer()),b=new Uint8Array(await blob.arrayBuffer())
  if(existing.type!==m.type||a.length!==b.length||!a.every((v,i)=>v===b[i]))throw Error('Конфликт локального файла '+m.name)
 }else await mediaPut(id,blob)
 return {...m,id}
}
export default function CollectionWorkshop({c,save,user,initialId,onChanged}){
 const [mine,setMine]=useState(false),[q,setQ]=useState(''),[page,setPage]=useState(0),[total,setTotal]=useState(0),[rows,setRows]=useState([]),[detail,setDetail]=useState(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[refresh,setRefresh]=useState(0)
 const lock=useRef(false)
 useEffect(()=>{let active=true;setLoading(true);setError('');const timer=setTimeout(()=>{api('collections'+(mine?'/mine':'')+'?'+new URLSearchParams({q,page:String(page)})).then(x=>{if(active){setRows(x.items);setTotal(x.total)}}).catch(e=>{if(active){setError(e.message);setRows([]);setTotal(0)}}).finally(()=>{if(active)setLoading(false)})},200);return()=>{active=false;clearTimeout(timer)}},[mine,q,page,refresh])
 useEffect(()=>{if(!initialId)return;let active=true;api('collections/'+initialId).then(x=>{if(active)setDetail(x)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[initialId])
 async function run(fn){if(lock.current)return;lock.current=true;setBusy(true);setError('');setMessage('');try{await fn();setRefresh(n=>n+1);onChanged?.()}catch(e){setError(e.message)}finally{setBusy(false);lock.current=false}}
 async function add(col,original=false){
  const fresh=await api('collections/'+col.publicId)
  const next=await collectPublication(c,fresh,{original,loadMedia})
  if(save(next)===false)throw Error('Не удалось сохранить коллекцию')
 }
 async function remove(col,restore){if(!user||!col.isOwner)return;await run(async()=>{if(restore)await add(col,true);await api('collections/'+col.publicId,{method:'DELETE'});setRows(old=>old.filter(x=>x.publicId!==col.publicId));setDetail(null);if(initialId)location.hash='workshop';setMessage(restore?'Оригинал коллекции возвращён. Публикация снята.':'Коллекция снята без скачивания. Отдельные раскидки остались опубликованными.')})}
 const status=<>{error&&<p className="bad" role="alert">{error}</p>}{message&&<p className="community-status" role="status">{message}</p>}</>
 if(detail)return <div className="panel community-detail"><button className="btn" disabled={busy} onClick={()=>{setDetail(null);if(initialId)location.hash='workshop'}}><ArrowLeft/> Назад</button><h2><Folder/> {detail.title}</h2><p>{detail.author} · {detail.items.length} раскидок</p><div className="community-grid">{detail.items.map(l=><article className="panel note-card" key={l.publicId}><small>{l.agent} / {l.map} · {l.side}</small><h3><a className="profile-publication-link" href={'#workshop/'+l.publicId}>{l.title}<ArrowUpRight size={14}/></a></h3><p>{l.site} · {l.ability}</p></article>)}</div><div className="community-actions">{detail.isOwner?<><button className="btn primary" disabled={busy} onClick={()=>{if(confirm('Вернуть коллекцию в локальную базу и снять её публикацию? Отдельные раскидки останутся онлайн.'))remove(detail,true)}}><Download/> Вернуть оригинал и снять</button><button className="btn" disabled={busy} onClick={()=>{if(confirm('Снять коллекцию без скачивания? Отдельные раскидки останутся онлайн.'))remove(detail,false)}}><Lock/> Снять без скачивания</button></>:<button className="btn primary" disabled={busy||!detail.items.length} onClick={()=>run(async()=>{await add(detail);setMessage('Коллекция сохранена в моей базе')})}><Download/> Скачать всю коллекцию</button>}</div>{busy&&<p role="status">Обработка раскидок и медиа…</p>}{status}</div>
 return <div className="community-page"><div className="panel community-filter"><div className="community-actions"><button className="btn" aria-pressed={!mine} onClick={()=>{setMine(false);setPage(0)}}><Globe/> Все коллекции</button><button className="btn" aria-pressed={mine} onClick={()=>{setMine(true);setPage(0)}}><Folder/> Мои публикации</button></div><input value={q} maxLength={100} placeholder="Поиск по названию коллекции" onChange={e=>{setQ(e.target.value);setPage(0)}}/></div>{status}{loading&&<p role="status">Загрузка…</p>}<div className="community-grid">{rows.map(col=><article key={col.publicId} className="panel note-card"><div className="community-card-top"><Folder size={24}/><span className="community-small">{col.items.length} раскидок</span></div><h3><a className="profile-publication-link" href={'#workshop/collection-'+col.publicId}>{col.title}<ArrowUpRight size={14}/></a></h3><p>{col.author}</p><div className="tag-row">{[...new Set(col.items.map(l=>l.map))].slice(0,5).map(m=><span key={m}>{m}</span>)}</div><div className="community-actions"><button className="btn" disabled={busy} onClick={()=>run(async()=>{setDetail(await api('collections/'+col.publicId))})}>Подробнее</button>{!col.isOwner&&<button className="btn" disabled={busy} onClick={()=>run(async()=>{await add(col);setMessage('Коллекция сохранена в моей базе')})}><Download size={16}/> В мою базу</button>}</div></article>)}</div>{!loading&&!rows.length&&!error&&<div className="panel community-empty">Нет коллекций</div>}{total>12&&<div className="community-inline"><button className="btn" disabled={!page||loading} onClick={()=>setPage(p=>p-1)}>Назад</button><span>{page+1} / {Math.ceil(total/12)}</span><button className="btn" disabled={(page+1)*12>=total||loading} onClick={()=>setPage(p=>p+1)}>Далее</button></div>}</div>
}
