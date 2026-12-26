import React,{useEffect,useRef,useState} from 'react'
import {buildZoneGrid,paintZoneGrid} from './atlasZones.js'

const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))

export function AtlasZones({image,blocks,frame,toneFor,hovered,onHover,onOpen}){
  const canvas=useRef(null)
  const [grid,setGrid]=useState(null)
  useEffect(()=>{
    let cancelled=false
    setGrid(null)
    const source=new Image()
    source.crossOrigin='anonymous'
    source.onload=()=>{
      if(cancelled)return
      try{
        const width=320,height=Math.max(1,Math.round(width*source.naturalHeight/source.naturalWidth))
        const sample=document.createElement('canvas')
        sample.width=width;sample.height=height
        const ctx=sample.getContext('2d',{willReadFrequently:true})
        ctx.drawImage(source,0,0,width,height)
        const data=ctx.getImageData(0,0,width,height).data
        const alpha=Uint8Array.from({length:width*height},(_,i)=>data[i*4+3])
        const ids=buildZoneGrid(alpha,width,height,blocks)
        if(!cancelled)setGrid({width,height,alpha,ids})
      }catch{ /* Individual text buttons remain a usable fallback. */ }
    }
    source.src=image
    return()=>{cancelled=true;source.onload=null}
  },[image,blocks])
  useEffect(()=>{
    if(!grid||!canvas.current)return
    const {width,height,alpha,ids}=grid
    const ctx=canvas.current.getContext('2d')
    const active=blocks.findIndex(b=>b.key===hovered)
    const pixels=paintZoneGrid(ids,alpha,width,height,blocks.map(b=>rgb(toneFor(b.key))),active)
    ctx.putImageData(new ImageData(pixels,width,height),0,0)
  },[grid,hovered,blocks,toneFor])
  if(!grid)return null
  const hit=e=>{
    const rect=e.currentTarget.getBoundingClientRect()
    const x=Math.floor((e.clientX-rect.left)/rect.width*grid.width)
    const y=Math.floor((e.clientY-rect.top)/rect.height*grid.height)
    if(x<0||y<0||x>=grid.width||y>=grid.height)return null
    return blocks[grid.ids[y*grid.width+x]]||null
  }
  return <canvas ref={canvas} width={grid.width} height={grid.height} className="atlas-zone-overlay"
    style={{left:frame.left,top:frame.top,width:frame.cropW,height:frame.cropH,cursor:hovered?'pointer':'default'}}
    aria-hidden="true"
    onPointerMove={e=>{const b=hit(e);onHover(b?.key||null)}}
    onPointerLeave={()=>onHover(null)}
    onClick={e=>{const b=hit(e);if(b)onOpen(b)}}/>
}
