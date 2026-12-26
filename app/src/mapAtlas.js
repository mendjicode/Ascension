import { MAPS } from './data.js'
import { mapId } from './mapArt.js'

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
    const request=Promise.resolve().then(()=>fetcher(API+'?language='+encodeURIComponent(language),{credentials:'omit'}))
      .then(response=>{if(!response.ok)throw Error('Не удалось загрузить каталог карт');return response.json()})
      .then(body=>prepareAtlas(body.data))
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
