export const REGIONS=['eu','na','ap','kr','br','latam']
export const rankName=v=>typeof v==='string'&&/^(Unranked|Radiant|(?:Iron|Bronze|Silver|Gold|Platinum|Diamond|Ascendant|Immortal) [123])$/.test(v)?v:null
export function verifiedLink(metadata){
 const v=metadata?.ascension_riot
 if(!v||v.verified!==true||v.rankOptIn!==true||!REGIONS.includes(v.region)||typeof v.puuid!=='string'||!/^[a-zA-Z0-9_-]{20,128}$/.test(v.puuid)||typeof v.riotId!=='string'||v.riotId.length>22||!v.riotId.includes('#'))return null
 return {puuid:v.puuid,region:v.region,riotId:v.riotId}
}
export function normalizeMMR(payload,link,now=new Date()){
 const d=payload?.data, current=d?.current
 if(payload?.status!==200||d?.account?.puuid!==link.puuid||!current)throw Error('Некорректный ответ рейтинга')
 const riotId=d.account.name+'#'+d.account.tag
 if(typeof d.account.name!=='string'||typeof d.account.tag!=='string'||riotId.toLowerCase()!==link.riotId.toLowerCase())throw Error('Riot ID изменился. Обнови привязку.')
 const tier=rankName(current.tier?.name)
 if(!tier)throw Error('Неизвестный ранг')
 const rr=tier==='Unranked'?null:current.rr
 if(rr!==null&&(!Number.isInteger(rr)||rr<0||rr>100000))throw Error('Некорректное значение RR')
 const peak=rankName(d.peak?.tier?.name)
 return {tier,rr,peak,peakSeason:typeof d.peak?.season?.short==='string'?d.peak.season.short.slice(0,20):null,region:link.region,riotId:link.riotId,updatedAt:now.toISOString(),source:'henrikdev'}
}
export async function fetchRank(link,key,fetcher=fetch){
 const url='https://api.henrikdev.xyz/valorant/v3/by-puuid/mmr/'+link.region+'/pc/'+encodeURIComponent(link.puuid)
 const r=await fetcher(url,{headers:{Authorization:key,Accept:'application/json'},signal:AbortSignal.timeout(10000),redirect:'error'})
 if(r.status===429)throw Error('Сервис рейтинга перегружен, попробуй позднее.')
 if(r.status===404)throw Error('Рейтинговые данные не найдены.')
 if(!r.ok)throw Error('Сервис рейтинга временно недоступен.')
 return normalizeMMR(await r.json(),link)
}
