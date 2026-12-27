import React,{useEffect,useRef,useState} from 'react'
import {Award,RefreshCw,Shield,Lock} from 'lucide-react'
import {supabase,rpc,unwrap} from './supabase.js'
const COLORS={Iron:'#a5a9ae',Bronze:'#cb9061',Silver:'#cbd9e5',Gold:'#ffd27a',Platinum:'#8ce2d8',Diamond:'#aa9cff',Ascendant:'#72e5aa',Immortal:'#ff7295',Radiant:'#ffe6a3',Unranked:'#9aa9be'}
export const rankMatches=(rank,id)=>!!rank&&!!id&&rank.riotId?.toLowerCase()===id.toLowerCase()
export function RankCard({rank,owner=false,verified=false,busy=false,message='',onRefresh}){
 if(!owner&&!rank)return null
 const color=COLORS[rank?.tier?.split(' ')[0]]||COLORS.Unranked
 const bar=rank?.rr!=null&&!/^(Immortal|Radiant)/.test(rank.tier)
 return <article className="panel profile-section rank-card" style={{'--rank-color':color}}>
 <div className="rank-heading"><h3><Award size={20}/> Рейтинговое звание</h3>{owner&&verified&&<button type="button" className="btn rank-refresh" disabled={busy} onClick={onRefresh}><RefreshCw size={16} className={busy?'rank-spin':''}/> {busy?'Обновляем…':'Обновить'}</button>}</div>
 {rank?<><div className="rank-main"><div className="rank-emblem"><Shield size={47} strokeWidth={1.4}/><Award size={30} strokeWidth={1.6}/></div><div><span className="rank-kicker">VALORANT · {rank.region.toUpperCase()}</span><strong>{rank.tier}</strong>{rank.rr!=null&&<div className="rank-rr">{rank.rr} RR</div>}</div></div>{bar&&<div className="rank-progress" role="progressbar" aria-label="Прогресс ранга" aria-valuenow={Math.min(rank.rr,100)} aria-valuemin={0} aria-valuemax={100}><span style={{width:Math.min(rank.rr,100)+'%'}}/></div>}<div className="rank-meta">{rank.peak&&<div><small>Пиковый ранг {rank.peakSeason&&'· '+rank.peakSeason.toUpperCase()}</small><b>{rank.peak}</b></div>}<div><small>Последнее обновление</small><b>{new Date(rank.updatedAt).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})}</b></div></div></>:<div className="rank-empty"><Lock size={24}/><div><b>{verified?'Рейтинг ещё не загружен':'Riot ID не подтверждён'}</b><p>{verified?'Обнови рейтинг после подключения сервиса.':'Автоматический рейтинг станет доступен после подтверждения аккаунта через Riot Sign On.'}</p></div></div>}
 {owner&&<p className="community-small">Рейтинг относится к соревновательному режиму на ПК и не влияет на мастерство агентов.</p>}{message&&<p role="status" className="community-status">{message}</p>}</article>
}
export function useRank(userId,riotId){
 const [rank,setRank]=useState(null),[verified,setVerified]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
 const generation=useRef(0),working=useRef(false)
 async function refresh(seq=generation.current){
  if(working.current)return
  working.current=true;setBusy(true);setMessage('')
  try{
   const result=await supabase.functions.invoke('riot-rank',{body:{}})
   if(result.error){let detail;try{detail=await result.error.context?.json()}catch{};throw Error(detail?.error||'Сервис рейтинга пока недоступен.')}
   if(seq===generation.current){if(result.data.rank)setRank(result.data.rank);setMessage(result.data.message||'Рейтинг обновлён')}
  }catch(e){if(seq===generation.current)setMessage(e.message)}finally{working.current=false;setBusy(false)}
 }
 useEffect(()=>{
  const seq=++generation.current;setRank(null);setVerified(false);setMessage('')
  if(!userId||!riotId)return
  ;(async()=>{try{
   const {user}=unwrap(await supabase.auth.getUser())
   if(seq!==generation.current||user?.id!==userId)return
   const link=user.app_metadata?.ascension_riot
   const ok=link?.verified===true&&link.rankOptIn===true&&link.riotId?.toLowerCase()===riotId.toLowerCase()
   setVerified(ok)
   const saved=await rpc('ascension_rank_get',{p_id:userId})
   if(seq!==generation.current)return
   if(rankMatches(saved,riotId))setRank(saved)
   if(ok&&(!saved||Date.now()-Date.parse(saved.updatedAt)>15*60*1000))refresh(seq)
  }catch{if(seq===generation.current)setMessage('Не удалось проверить рейтинг.')}})()
  return()=>{generation.current++}
 },[userId,riotId])
 return {rank:rankMatches(rank,riotId)?rank:null,verified,busy,message,onRefresh:()=>refresh()}
}
