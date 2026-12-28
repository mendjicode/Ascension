import {cleanLineup,uid,now} from './community.js'

// Import all members in one local save; preserve existing copies and their edits.
export async function collectPublication(c,publication,{original=false,loadMedia,newId=uid,stamp=now}={}){
 if(original&&!publication.isOwner)throw Error('Только автор может восстановить оригинал')
 const lineups=[...c.lineups],members=[]
 for(const l of publication.items){
  const localId=l.localId||l.id
  const existing=lineups.find(x=>original?x.id===localId:x.origin?.id===l.publicId)
  if(existing){members.push(existing.id);continue}
  const media=[]
  for(const m of l.media)media.push(await loadMedia(l,m,original))
  const v=cleanLineup({...l,id:original?localId:newId(),media,origin:original?null:{id:l.publicId,author:l.author},favorite:false,createdAt:original?l.createdAt:stamp(),updatedAt:stamp()})
  lineups.unshift(v);members.push(v.id)
 }
 const old=c.collections.find(x=>original?x.id===publication.localId:x.origin?.id===publication.publicId)
 if(original&&!publication.localId)throw Error('Не найден ID оригинала')
 const collection={id:old?.id||(original?publication.localId:newId()),title:old?.title||publication.title,items:[...new Set([...(old?.items||[]),...members])],public:old?.public||false,origin:original?null:{id:publication.publicId,author:publication.author},createdAt:old?.createdAt||stamp(),updatedAt:stamp(),tags:[]}
 return { ...c,lineups,collections:old?c.collections.map(x=>x.id===old.id?collection:x):[collection,...c.collections] }
}
