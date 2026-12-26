import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {buildZoneGrid,buildNearestZoneGrid,paintZoneGrid} from './atlasZones.js'

const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))

export function AtlasZones({image,imageRef,blocks,frame,toneFor,hovered,onHover,onOpen}){
  const canvas=useRef(null)
  const [sample,setSample]=useState(null)
  const width=400,height=Math.max(1,Math.round(width/frame.ratio))
  const nearest=useMemo(()=>buildNearestZoneGrid(width,height,blocks),[width,height,blocks])
  useEffect(()=>{
    // The visible map is enough to render the hatch, even when a cached
    // external image cannot be read. A separate CORS request only improves
    // corridor membership and prevents clicks in transparent areas.
    let cancelled=false
    const source=new Image()
    source.crossOrigin='anonymous'
    source.onload=()=>{
      if(cancelled)return
      try{
        const scratch=document.createElement('canvas')
        scratch.width=width;scratch.height=height
        const ctx=scratch.getContext('2d',{willReadFrequently:true})
        ctx.drawImage(source,0,0,width,height)
        const data=ctx.getImageData(0,0,width,height).data
        const alpha=Uint8Array.from({length:width*height},(_,i)=>data[i*4+3])
        const ids=buildZoneGrid(alpha,width,height,blocks)
        if(!cancelled)setSample({image,blocks,width,height,alpha,ids})
      }catch{/* The nearest-callout layer remains visible and interactive. */}
    }
    const url=new URL(image)
    url.searchParams.set('ascension-zones','2')
    source.src=url.href
    return()=>{cancelled=true;source.onload=null}
  },[image,width,height,blocks])
  const exact=sample?.image===image&&sample.blocks===blocks&&sample.width===width&&sample.height===height?sample:null
  const ids=exact?.ids||nearest
  useLayoutEffect(()=>{
    const target=canvas.current,source=imageRef.current
    if(!target||!source?.complete||!source.naturalWidth)return
    const ctx=target.getContext('2d')
    const active=blocks.findIndex(b=>b.key===hovered)
    ctx.globalCompositeOperation='source-over'
    ctx.putImageData(new ImageData(paintZoneGrid(ids,exact?.alpha,width,height,blocks.map(b=>rgb(toneFor(b.key))),active),width,height),0,0)
    if(!exact){
      // A regular image may taint a canvas, but destination-in is safe and
      // does not inspect pixels. Hatching follows the visible map silhouette.
      ctx.globalCompositeOperation='destination-in'
      ctx.drawImage(source,0,0,width,height)
      ctx.globalCompositeOperation='source-over'
    }
  },[image,imageRef,ids,exact,width,height,blocks,toneFor,hovered])
  const hit=e=>{
    const rect=e.currentTarget.getBoundingClientRect()
    const x=Math.floor((e.clientX-rect.left)/rect.width*width)
    const y=Math.floor((e.clientY-rect.top)/rect.height*height)
    if(x<0||y<0||x>=width||y>=height)return null
    return blocks[ids[y*width+x]]||null
  }
  return <canvas ref={canvas} width={width} height={height} className="atlas-zone-overlay"
    style={{left:frame.left,top:frame.top,width:frame.cropW,height:frame.cropH,cursor:hovered?'pointer':'default'}}
    aria-hidden="true"
    onPointerMove={e=>{const b=hit(e);onHover(b?.key||null)}}
    onPointerLeave={()=>onHover(null)}
    onClick={e=>{const b=hit(e);if(b)onOpen(b)}}/>
}
