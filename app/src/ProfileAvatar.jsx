import React,{useEffect,useRef,useState} from 'react'
import {Camera,ImagePlus,RotateCcw,UserCircle,X,Check} from 'lucide-react'
import {addMedia,mediaGet,inspectFile} from './media.js'
import {downloadRemote} from './cloud.js'
import {cropRect} from './profileLogic.js'
export function ProfileAvatar({value,remote,className='',name='Игрок'}){
 const [url,setUrl]=useState('')
 useEffect(()=>{let alive=true,href;setUrl('');if(!value)return
  (remote?downloadRemote(remote):mediaGet(value.id)).then(blob=>{if(alive&&blob){href=URL.createObjectURL(blob);setUrl(href)}}).catch(()=>{})
  return()=>{alive=false;if(href)URL.revokeObjectURL(href)}
 },[value?.id,remote])
 return <div className={'profile-avatar '+className}>{url?<img src={url} alt={'Аватар '+name}/>:<UserCircle aria-hidden="true"/>}</div>
}
export function AvatarEditor({value,onChange,name}){
 const input=useRef(),canvas=useRef(),drag=useRef(),generation=useRef(0),[source,setSource]=useState(null),[zoom,setZoom]=useState(1),[offset,setOffset]=useState({x:0,y:0}),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 useEffect(()=>()=>{generation.current++},[])
 useEffect(()=>()=>{source?.close?.()},[source])
 const reset=()=>{setZoom(1);setOffset({x:0,y:0})}
 useEffect(()=>{if(!source||!canvas.current)return;const ctx=canvas.current.getContext('2d'),{sx,sy,size}=cropRect(source.width,source.height,zoom,offset.x,offset.y);ctx.clearRect(0,0,512,512);ctx.drawImage(source,sx,sy,size,size,0,0,512,512)},[source,zoom,offset])
 async function choose(file){
  if(!file)return
  const id=++generation.current;setError('');setBusy(true)
  try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('Выбери JPG, PNG или WebP до 20 МБ');await inspectFile(file);const pic=await createImageBitmap(file);if(id!==generation.current){pic.close();return}setSource(pic);reset()}
  catch(e){if(id===generation.current)setError(e.message||'Не удалось открыть изображение')}finally{if(id===generation.current)setBusy(false)}
 }
 async function apply(){
  if(!source||!canvas.current||busy)return
  const id=++generation.current;setBusy(true);setError('')
  try{const blob=await new Promise((resolve,reject)=>canvas.current.toBlob(b=>b?resolve(b):reject(Error('Не удалось создать аватар')),'image/webp',.9));const ext=blob.type==='image/png'?'png':'webp';const ref=await addMedia(new File([blob],'avatar.'+ext,{type:blob.type}),true);if(id===generation.current){onChange(ref);setSource(null)}}catch(e){if(id===generation.current)setError(e.message)}finally{if(id===generation.current)setBusy(false)}
 }
 const clamp=n=>Math.max(-1,Math.min(1,n))
 function move(e){if(!drag.current||!source)return;const a=drag.current,c=e.currentTarget.getBoundingClientRect(),r=cropRect(source.width,source.height,zoom);setOffset({x:clamp(a.x-(e.clientX-a.cx)*2*r.size/Math.max(1,source.width-r.size)/c.width),y:clamp(a.y-(e.clientY-a.cy)*2*r.size/Math.max(1,source.height-r.size)/c.height)})}
 return <div className="avatar-editor"><input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>{choose(e.target.files?.[0]);e.target.value=''}}/>
 <div className="avatar-editor-row"><ProfileAvatar value={value} name={name}/><div><button className="btn" type="button" disabled={busy} onClick={()=>input.current.click()}><Camera size={17}/> {value?'Заменить аватар':'Загрузить аватар'}</button>{value&&<button className="btn avatar-remove" type="button" disabled={busy} onClick={()=>onChange(null)}>Удалить</button>}<small>JPG, PNG, WebP · до 20 МБ</small></div></div>
 {source&&<section className="avatar-crop"><div className="avatar-crop-heading"><b>Кадрирование</b><button type="button" className="btn icon-btn" aria-label="Отменить кадрирование" disabled={busy} onClick={()=>setSource(null)}><X size={18}/></button></div><div className="crop-layout"><div className="crop-canvas"><canvas ref={canvas} width="512" height="512" aria-label="Перетаскивай изображение для кадрирования" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:offset.x,y:offset.y,cx:e.clientX,cy:e.clientY}}} onPointerMove={move} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}/><div className="crop-circle"/></div><div className="crop-controls"><label>Масштаб <input type="range" min="1" max="4" step=".01" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label><label>По горизонтали <input type="range" min="-1" max="1" step=".01" value={offset.x} onChange={e=>setOffset(o=>({...o,x:Number(e.target.value)}))}/></label><label>По вертикали <input type="range" min="-1" max="1" step=".01" value={offset.y} onChange={e=>setOffset(o=>({...o,y:Number(e.target.value)}))}/></label><button className="btn" type="button" onClick={reset}><RotateCcw size={15}/> Сбросить</button><button className="btn primary" type="button" disabled={busy} onClick={apply}><Check size={16}/> Применить кадр</button></div></div></section>}
 {error&&<p className="bad" role="alert">{error}</p>}</div>
}
