import { AGENTS, MAPS } from './data.js'
import {cleanRiotId} from './profileLogic.js'
export const MAX_IMAGE = 10 * 1024 * 1024
export const MAX_VIDEO = 30 * 1024 * 1024
export const MEDIA_TYPES = ['image/jpeg','image/png','image/webp','video/mp4','video/webm']
export const SIDES = ['Attack','Defense']
export const DIFFICULTIES = ['Легко','Средне','Сложно']
export const emptyCommunity = () => ({notes:[],lineups:[],collections:[],profile:{nickname:'',bio:'',public:true,avatar:null,riotId:''}})
export const uid = () => crypto.randomUUID()
export const now = () => new Date().toISOString()
const names = () => AGENTS.map(a=>a.name)
export function cleanText(v,max,label,required=false){
 if(typeof v!=='string'||v.length>max||required&&!v.trim())throw Error('Некорректное поле: '+label)
 return v.trim()
}
export function cleanId(v){if(typeof v!=='string'||!/^[a-zA-Z0-9_-]{1,120}$/.test(v))throw Error('Некорректный ID');return v}
function time(v){if(typeof v!=='string'||!Number.isFinite(Date.parse(v)))throw Error('Некорректная дата');return v}
export function cleanMedia(v){
 if(!v||!MEDIA_TYPES.includes(v.type)||!Number.isInteger(v.size)||v.size<=0||v.size>(v.type.startsWith('video/')?MAX_VIDEO:MAX_IMAGE))throw Error('Некорректный медиафайл')
 return {id:cleanId(v.id),type:v.type,size:v.size,name:cleanText(v.name,160,'файл')}
}
const list=(v,max,fn)=>{if(!Array.isArray(v)||v.length>max)throw Error('Слишком много объектов или неверный список');return v.map(fn)}
const unique=(v)=>{if(new Set(v.map(o=>o.id)).size!==v.length)throw Error('Повторяющийся ID');return v}
const tags=v=>[...new Set(list(v??[],12,x=>cleanText(x,34,'тег',true)))]
const opt=(v,allowed,field)=>{if(!v)return '';if(!allowed.includes(v))throw Error('Некорректное поле: '+field);return v}
const base=v=>({id:cleanId(v.id),title:cleanText(v.title,100,'название',true),createdAt:time(v.createdAt),updatedAt:time(v.updatedAt),tags:tags(v.tags)})
export function cleanNote(v){
 const media=unique(list(v.media??[],5,cleanMedia))
 if(media.some(m=>!m.type.startsWith('image/')))throw Error('В заметках только изображения')
 return {...base(v),body:cleanText(v.body??'',10000,'текст'),agent:opt(v.agent,names(),'агент'),map:opt(v.map,MAPS,'карта'),pinned:v.pinned===true,media}
}
export function cleanLineup(v){
 const media=unique(list(v.media??[],5,cleanMedia))
 if(!media.length)throw Error('Добавь хотя бы одно изображение или видео')
 const agent=opt(v.agent,names(),'агент'),map=opt(v.map,MAPS,'карта'),side=opt(v.side,SIDES,'сторона')
 if(!agent||!map||!side)throw Error('Выбери агента, карту и сторону')
 return {...base(v),agent,map,side,site:cleanText(v.site,70,'точка',true),ability:cleanText(v.ability,70,'способность',true),description:cleanText(v.description,3000,'описание',true),steps:cleanText(v.steps,6000,'инструкция',true),difficulty:opt(v.difficulty,DIFFICULTIES,'сложность')||'Средне',purpose:cleanText(v.purpose??'',100,'назначение'),media,favorite:v.favorite===true,origin:v.origin?{id:cleanId(v.origin.id),author:cleanText(v.origin.author,60,'автор')}:null}
}
export function cleanProfile(v={}){
 const avatar=v.avatar?cleanMedia(v.avatar):null
 if(avatar&&!avatar.type.startsWith('image/'))throw Error('Аватар должен быть изображением')
 return {nickname:cleanText(v.nickname??'',40,'ник'),bio:cleanText(v.bio??'',400,'описание'),public:v.public===undefined?true:v.public===true,avatar,riotId:cleanRiotId(v.riotId),...(v.shareRank===true&&v.riotId?{shareRank:true}:{})}
}
export function cleanCommunity(v){
 if(!v||typeof v!=='object')throw Error('Неверные данные сообщества')
 const notes=unique(list(v.notes??[],1000,cleanNote)),lineups=unique(list(v.lineups??[],500,cleanLineup))
 const collections=unique(list(v.collections??[],200,c=>({...base({...c,tags:[]}),items:[...new Set(list(c.items??[],500,cleanId))].filter(id=>lineups.some(l=>l.id===id)),public:c.public===true,...(c.origin?{origin:{id:cleanId(c.origin.id),author:cleanText(c.origin.author,60,'автор')}}:{})})))
 return {notes,lineups,collections,profile:cleanProfile(v.profile)}
}
export function migrateCommunity(data){
 if(data.community)return data
 const community=emptyCommunity()
 community.notes=Object.entries(data.notes||{}).map(([key,body],i)=>{
  const [agent,map]=key.split('|'),t='1970-01-01T00:00:00.000Z'
  return {id:'legacy-'+i,title:agent+' / '+map,agent,map,body,pinned:false,tags:[],media:[],createdAt:t,updatedAt:t}
 })
 return {...data,community,notes:{}}
}
export function allMedia(data){
 const c=data.community||emptyCommunity(), refs=[...c.notes.flatMap(n=>n.media),...c.lineups.flatMap(l=>l.media),...(c.profile.avatar?[c.profile.avatar]:[])]
 const map=new Map()
 for(const m of refs){if(map.has(m.id)&&JSON.stringify(map.get(m.id))!==JSON.stringify(m))throw Error('Конфликт медиафайлов');map.set(m.id,m)}
 return [...map.values()]
}
export function matchLineup(l,f){
 const q=(f.q||'').trim().toLowerCase()
 return (!f.agent||l.agent===f.agent)&&(!f.map||l.map===f.map)&&(!f.side||l.side===f.side)&&(!f.difficulty||l.difficulty===f.difficulty)&&(!f.site||l.site.toLowerCase().includes(f.site.toLowerCase()))&&(!f.ability||l.ability.toLowerCase().includes(f.ability.toLowerCase()))&&(!f.favorite||l.favorite)&&(!q||[l.title,l.description,l.steps,l.purpose,...l.tags].join(' ').toLowerCase().includes(q))
}
export function deleteLineup(c,id){return {...c,lineups:c.lineups.filter(l=>l.id!==id),collections:c.collections.map(v=>({...v,items:v.items.filter(k=>k!==id)}))}}

