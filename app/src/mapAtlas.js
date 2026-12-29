import { MAPS } from './data.js'
import { mapId } from './mapArt.js'
import {localizeCallouts} from './communityCallouts.js'

const API = 'https://valorant-api.com/v1/maps'
const LANGUAGES = ['en-US','ru-RU']
const pending = new Map()

// Unreal world axes differ from the flat minimap axes: screen X uses world Y,
// screen Y uses world X. The API supplies the scale and translation per map.
export function calloutPoint(map, location) {
  const values = [map.xMultiplier,map.yMultiplier,map.xScalarToAdd,map.yScalarToAdd,location?.x,location?.y]
  if (!values.every(Number.isFinite) || !map.xMultiplier || !map.yMultiplier) return null
  const x = location.y * map.xMultiplier + map.xScalarToAdd
  const y = location.x * map.yMultiplier + map.yScalarToAdd
  return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? {x,y} : null
}

function imageUrl(value) {
  try {
    const url = new URL(value)
    return url.origin === 'https://media.valorant-api.com' && /^\/maps\/[^/]+\/displayicon\.png$/i.test(url.pathname) ? url.href : ''
  } catch { return '' }
}

export function prepareAtlas(rows) {
  if (!Array.isArray(rows)) throw Error('Каталог карт недоступен')
  const byId = new Map(rows.map(row=>[row?.uuid,row]))
  return Object.fromEntries(MAPS.flatMap(name=>{
    const row=byId.get(mapId(name))
    const image=imageUrl(row?.displayIcon)
    if(!row || !image) return []
    const positions=(Array.isArray(row.callouts)?row.callouts:[]).flatMap((callout,index)=>{
      const point=calloutPoint(row,callout?.location)
      const region=typeof callout?.regionName==='string'?callout.regionName.trim():''
      const group=typeof callout?.superRegionName==='string'?callout.superRegionName.trim():''
      if(!point || !region)return []
      const text=group && !region.toLowerCase().startsWith(group.toLowerCase()+' ') ? group+' '+region : region
      const type=String(callout.superRegion||'').split('::').pop()||group
      return [{id:index,...point,text,region,group,type}]
    })
    return [[name,{name,image,positions}]]
  }))
}

export function loadAtlas(language='en-US', fetcher=fetch) {
  if(!LANGUAGES.includes(language))return Promise.reject(Error('Неподдерживаемый язык'))
  if(!pending.has(language)){
    const request=Promise.resolve().then(()=>fetcher(API+'?language=en-US',{credentials:'omit'}))
      .then(response=>{if(!response.ok)throw Error('Не удалось загрузить каталог карт');return response.json()})
      .then(body=>Object.fromEntries(Object.entries(prepareAtlas(body.data)).map(([name,map])=>[name,{...map,positions:localizeCallouts(name,map.positions,language)}])))
      .catch(error=>{pending.delete(language);throw error})
    pending.set(language,request)
  }
  return pending.get(language)
}

// Use the catalog's actual region membership, not artificial rectangular
// subdivisions. The full bounds are used for zoom; the site/spawn for its label.
export function buildMapBlocks(positions = []) {
  const names = {A:'A Site',B:'B Site',C:'C Site',Mid:'Mid',DefenderSide:'CT Spawn',AttackerSide:'T Spawn'}
  const groups = new Map()
  for (const p of positions) {
    const key = p.type || p.group || 'Other'
    if (!groups.has(key)) groups.set(key,[])
    groups.get(key).push(p)
  }
  return [...groups].map(([key,points])=>{
    const minX=Math.min(...points.map(p=>p.x)), maxX=Math.max(...points.map(p=>p.x))
    const minY=Math.min(...points.map(p=>p.y)), maxY=Math.max(...points.map(p=>p.y))
    const center={x:(minX+maxX)/2,y:(minY+maxY)/2}
    const anchor=points.find(p=>/^(site|spawn|точка|база|место появления|зона появления)(\s|$)/i.test(p.region))
      || points.reduce((best,p)=>Math.hypot(p.x-center.x,p.y-center.y)<Math.hypot(best.x-center.x,best.y-center.y)?p:best)
    return {key,label:names[key]||points[0].group||key,points,count:points.length,anchor,center,bounds:{minX,maxX,minY,maxY}}
  }).sort((a,b)=>(Object.keys(names).indexOf(a.key)+7)%7-(Object.keys(names).indexOf(b.key)+7)%7)
}

export function blockZoom(block, width, height, baseWidth, ratio=1) {
  if(!block||!width||!height||!baseWidth)return 2.25
  const {minX,maxX,minY,maxY}=block.bounds
  const fitX=width/(baseWidth*Math.max(.14,maxX-minX+.19))
  const fitY=height/(baseWidth/ratio*Math.max(.14,maxY-minY+.19))
  return Math.max(1.6,Math.min(3.2,fitX,fitY))
}

// Fit a cropped block in the viewport. No minimum zoom: a wide region must
// never get clipped. Keep labels in the overlay, outside the crop if needed.
export function fitBlockFrame(block,width,height,ratio=1){
  if(!width||!height)return null
  const b=block?.bounds||{minX:0,maxX:1,minY:0,maxY:1}
  function extent(lo,hi){
    if(!block)return [0,1]
    const center=(lo+hi)/2,half=Math.max(.115,(hi-lo)/2+.055)
    return [Math.max(0,center-half),Math.min(1,center+half)]
  }
  const [x0,x1]=extent(b.minX,b.maxX), [y0,y1]=extent(b.minY,b.maxY)
  const inset=block?12:2
  const scale=Math.min(Math.max(1,width-inset*2)/(x1-x0),Math.max(1,height-inset*2)*ratio/(y1-y0))
  const cropW=(x1-x0)*scale,cropH=(y1-y0)*scale/ratio
  return {x0,y0,scale,ratio,cropW,cropH,left:(width-cropW)/2,top:(height-cropH)/2}
}

export function layoutBlockLabels(points,frame,width,height,measureText){
  if(!frame)return []
  const placed=[]
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
  const font=width<420?10:12, h=font+10
  for(const p of points){
    const ax=frame.left+(p.x-frame.x0)*frame.scale,ay=frame.top+(p.y-frame.y0)*frame.scale/frame.ratio
    // The font is measured in CSS pixels. A conservative fallback protects
    // Cyrillic/wide characters when canvas or the webfont is unavailable.
    const measured=measureText?.(p.text,font)
    const textWidth=Number.isFinite(measured)&&measured>0?measured:Array.from(p.text).length*font*.9
    const w=Math.min(width-8,Math.max(39,Math.ceil(textWidth)+12))
    let best=null,score=Infinity
    // Include candidates above, below, left/right, and farther away. Penalize
    // overlapping labels far more heavily than distance from the actual point.
    for(let dy=-100;dy<=100;dy+=h+3){
      for(let dx=-140;dx<=140;dx+=20){
        const x=clamp(ax-w/2+dx,4,width-w-4),y=clamp(ay-h/2+dy,4,height-h-4)
        const overlap=placed.reduce((sum,o)=>sum+Math.max(0,Math.min(x+w+3,o.x+o.w+3)-Math.max(x,o.x))*Math.max(0,Math.min(y+h+3,o.y+o.h+3)-Math.max(y,o.y)),0)
        const covers=points.reduce((sum,q)=>{
          const px=frame.left+(q.x-frame.x0)*frame.scale,py=frame.top+(q.y-frame.y0)*frame.scale/frame.ratio
          return sum+(px>x-3&&px<x+w+3&&py>y-3&&py<y+h+3?1:0)
        },0)
        const cost=overlap*100+Math.hypot(x+w/2-ax,y+h/2-ay)+covers*35
        if(cost<score){score=cost;best={p,x,y,w,h,ax,ay,font}}
      }
    }
    placed.push(best)
  }
  return placed
}

