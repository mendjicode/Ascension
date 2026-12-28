import {cleanMedia,uid,MAX_IMAGE,MAX_VIDEO,MEDIA_TYPES,allMedia} from './community.js'
const open = () => new Promise((resolve,reject)=>{
 const r=indexedDB.open('ascension-media',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('files')
 r.onsuccess=()=>resolve(r.result)
 r.onerror=()=>reject(r.error)
})
async function run(mode,fn){
 const db=await open()
 return new Promise((resolve,reject)=>{
 const tx=db.transaction('files',mode),r=fn(tx.objectStore('files'))
 tx.oncomplete=()=>{db.close();resolve(r.result)}
 tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('Не удалось записать медиа'))}
 })
}
let scope=''
export const setMediaScope=userId=>{scope=userId?'account:'+userId+':':''}
export const mediaGet=id=>{const key=scope+id;return run('readonly',s=>s.get(key))}
export const mediaPut=(id,blob)=>{const key=scope+id;return run('readwrite',s=>s.put(blob,key))}
export async function copyGuestMedia(data,userId){
 const prefix='account:'+userId+':'
 for(const ref of allMedia(data)){
  const blob=await run('readonly',s=>s.get(ref.id))
  if(!blob||blob.type!==ref.type||blob.size!==ref.size)throw Error('Гостевой файл отсутствует: '+ref.name)
  await inspectFile(blob)
  const key=prefix+ref.id
  const old=await run('readonly',s=>s.get(key))
  if(old){const a=new Uint8Array(await old.arrayBuffer()),b=new Uint8Array(await blob.arrayBuffer());if(a.length!==b.length||!a.every((v,i)=>v===b[i]))throw Error('Конфликт гостевого медиа')}
  else await run('readwrite',s=>s.put(blob,key))
 }
}
export async function inspectFile(blob){
 const a=new Uint8Array(await blob.slice(0,16).arrayBuffer())
 const str=(i,n)=>String.fromCharCode(...a.slice(i,i+n))
 const ok=blob.type==='image/jpeg'?a[0]===255&&a[1]===216&&a[2]===255:
 blob.type==='image/png'?a[0]===137&&str(1,3)==='PNG'&&a[4]===13&&a[5]===10&&a[6]===26&&a[7]===10:
 blob.type==='image/webp'?str(0,4)==='RIFF'&&str(8,4)==='WEBP':
 blob.type==='video/mp4'?str(4,4)==='ftyp':
 blob.type==='video/webm'?a[0]===26&&a[1]===69&&a[2]===223&&a[3]===163:false
 if(!ok)throw Error('Содержимое файла не соответствует формату')
}
export async function addMedia(file,imagesOnly=false){
 if(!MEDIA_TYPES.includes(file.type)||imagesOnly&&!file.type.startsWith('image/'))throw Error('Поддерживаются JPG, PNG, WebP, MP4 и WebM')
 if(file.size>(file.type.startsWith('video/')?MAX_VIDEO:MAX_IMAGE)||!file.size)throw Error('Изображение до 10 МБ, видео до 30 МБ')
 await inspectFile(file)
 const ref=cleanMedia({id:uid(),name:file.name.slice(0,160),type:file.type,size:file.size})
 await mediaPut(ref.id,file)
 return ref
}
export function toDataURL(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob)})}
export async function packBackup(data,prefs){
 const media={}
 for(const ref of allMedia(data)){
  const blob=await mediaGet(ref.id)
  if(!blob)throw Error('В хранилище нет файла '+ref.name+'. Синхронизируй медиа перед экспортом.')
  media[ref.id]=await toDataURL(blob)
 }
 return {...data,mediaArchive:media,graphics:prefs}
}
export async function restoreMedia(data,archive){
 const refs=allMedia(data)
 if(!refs.length)return
 if(!archive||typeof archive!=='object')throw Error('Резервная копия не содержит медиа')
 const checked=[]
 for(const m of refs){
  const uri=archive[m.id]
  if(typeof uri!=='string'||!uri.startsWith('data:'+m.type+';base64,')||uri.length>m.size*1.5+100)throw Error('Отсутствует или повреждён файл '+m.name)
  const blob=await (await fetch(uri)).blob()
  if(blob.type!==m.type||blob.size!==m.size)throw Error('Размер файла не совпадает')
  await inspectFile(blob);checked.push([m.id,blob])
 }
 // Never overwrite an existing different blob referenced by another saved record.
 for(const [id,b] of checked){
  const old=await mediaGet(id)
  if(old){const [x,y]=await Promise.all([old.arrayBuffer(),b.arrayBuffer()]);if(x.byteLength!==y.byteLength||!new Uint8Array(x).every((v,i)=>v===new Uint8Array(y)[i]))throw Error('Конфликт медиафайла '+id)}
  else await mediaPut(id,b)
 }
}
