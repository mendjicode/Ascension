import {useEffect,useRef,useState} from 'react'
import {allMedia,migrateCommunity} from './community.js'
import {mediaGet,mediaPut,inspectFile} from './media.js'
import {validateData} from './data.js'
import {api,downloadRemote} from './supabaseApi.js'
export {api,downloadRemote}
export const json=(method,data)=>({method,body:JSON.stringify(data)})
export async function uploadMedia(ref){
 const b=await mediaGet(ref.id);if(!b)throw Error('Отсутствует локальный файл '+ref.name)
 if(b.type!==ref.type||b.size!==ref.size)throw Error('Повреждён локальный файл '+ref.name)
 await inspectFile(b)
 await api('media/'+ref.id,{method:'PUT',body:b,headers:{'Content-Type':ref.type,'X-Media-Name':encodeURIComponent(ref.name)}})
}
export async function fetchMedia(url,ref){
 const b=await downloadRemote(url)
 if(b.type!==ref.type||b.size!==ref.size)throw Error('Неверный формат или размер медиа')
 await inspectFile(b);await mediaPut(ref.id,b);return b
}
export async function hydrateMedia(data){
 for(const ref of allMedia(data)){if(!await mediaGet(ref.id))await fetchMedia('/api/media/'+ref.id,ref)}
}
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v
const encode=(data,prefs)=>JSON.stringify(canonical({data,prefs}))
export function useCloud(data,prefs,apply,user){
 const [session,setSession]=useState(null),[state,setState]=useState('checking'),[message,setMessage]=useState(''),[remote,setRemote]=useState(null)
 const base=useRef(null),latest=useRef({data,prefs}),busy=useRef(false),refreshing=useRef(false),sent=useRef(new Set()),mounted=useRef(true),remoteRef=useRef(null)
 latest.current={data,prefs}
 async function refresh(){
  if(!user){setSession({user:null,configured:true});setState('guest');return}
  if(refreshing.current)return
  refreshing.current=true
  try{
   const info=await api('session');if(!mounted.current)return
   setSession(info)
   if(info.user?.id!==user.id){setState('offline');return}
   const r=await api('snapshot');if(!mounted.current)return
   const previous=remoteRef.current
   const local=encode(latest.current.data,latest.current.prefs)
   const remoteValue=r.snapshot?encode(r.snapshot.data,r.snapshot.prefs):null
   setRemote(r);base.current=r.revision
   if(remoteValue&&remoteValue===local){
    remoteRef.current=r;setState('ready');setMessage('Синхронизировано')
   }else if(previous?.snapshot&&encode(previous.snapshot.data,previous.snapshot.prefs)===local&&r.snapshot){
    const d=migrateCommunity(validateData(r.snapshot.data))
    await hydrateMedia(d)
    if(!mounted.current||!await apply(d,r.snapshot.prefs))throw Error('Не удалось применить обновления из облака')
    remoteRef.current=r;setRemote(r);setState('ready');setMessage('Получены изменения с другого устройства')
   }else if(!r.snapshot){
    remoteRef.current=r;setState('choose')
   }else{
    setState('choose');setMessage('Обнаружены изменения. Выбери версию, чтобы не потерять данные.')
   }
  }catch(e){if(mounted.current){setState('offline');setMessage(e.message)}}
  finally{refreshing.current=false}
 }
 useEffect(()=>{
  mounted.current=true
  refresh()
  const poll=setInterval(()=>{if(document.visibilityState==='visible')refresh()},15000)
  const onFocus=()=>refresh()
  window.addEventListener('focus',onFocus)
  document.addEventListener('visibilitychange',onFocus)
  return()=>{mounted.current=false;clearInterval(poll);window.removeEventListener('focus',onFocus);document.removeEventListener('visibilitychange',onFocus)}
 },[user?.id])
 async function push(){
  if(busy.current||base.current===null||!user)return
  busy.current=true;setState('saving');setMessage('Отправка данных…')
  const s=latest.current
  const ensure=async()=>{if(!mounted.current||(await api('session')).user?.id!==user.id)throw Error('Аккаунт изменился')}
  try{
   await ensure()
   for(const m of allMedia(s.data)){await ensure();if(!sent.current.has(m.id)){await uploadMedia(m);sent.current.add(m.id)}}
   await ensure()
   const r=await api('snapshot',json('PUT',{revision:base.current,snapshot:s,userId:user.id}))
   base.current=r.revision;remoteRef.current={revision:r.revision,snapshot:s};setRemote({revision:r.revision,snapshot:s});setState('ready');setMessage('Синхронизировано')
  }catch(e){
   if(e.status===409||e.code==='40001'){try{const r=await api('snapshot');setRemote(r);base.current=r.revision;setState('choose');setMessage('Обнаружены изменения на другом устройстве. Выбери версию.')}catch(err){setState('error');setMessage(err.message)}}
   else{setState('error');setMessage(e.message)}
  }finally{busy.current=false}
 }
 useEffect(()=>{
  if(state!=='ready'||!remote?.snapshot||encode(data,prefs)===encode(remote.snapshot.data,remote.snapshot.prefs))return
  const t=setTimeout(()=>push(),900)
  return()=>clearTimeout(t)
 },[data,prefs,state,remote])
 async function takeCloud(){
  if(!remote?.snapshot)return
  try{const d=migrateCommunity(validateData(remote.snapshot.data));await hydrateMedia(d);if(!await apply(d,remote.snapshot.prefs))throw Error('Не удалось сохранить копию');remoteRef.current=remote;setState('ready');setMessage('Облако загружено')}catch(e){setState('error');setMessage(e.message)}
 }
 async function logout(all=false){try{await api(all===true?'auth/logout-all':'auth/logout',json('POST',{}));setSession({user:null,configured:session?.configured});setState('guest');base.current=null;remoteRef.current=null;sent.current.clear();setRemote(null);setMessage('Выход выполнен. Локальная копия сохранена.')}catch(e){setMessage(e.message)}}
 return {session,state,message,remote,refresh,push,takeCloud,logout}
}
