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
