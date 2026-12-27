import {createClient} from 'npm:@supabase/supabase-js@2.121.0'
import {verifiedLink,fetchRank} from './rank.mjs'
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'}
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json'}})
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers:cors})
 if(req.method!=='POST')return reply({error:'Метод не поддерживается'},405)
 const auth=req.headers.get('Authorization')||''
 if(!auth.startsWith('Bearer '))return reply({error:'Войди в аккаунт'},401)
 const url=Deno.env.get('SUPABASE_URL')!, service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
 try{
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}})
  const {data:{user},error}=await admin.auth.getUser(auth.slice(7))
  if(error||!user)return reply({error:'Войди в аккаунт'},401)
  const link=verifiedLink(user.app_metadata)
  if(!link)return reply({error:'Нужна подтверждённая привязка Riot Sign On'},403)
  const key=Deno.env.get('HENRIK_API_KEY')
  if(Deno.env.get('RIOT_RANK_ENABLED')!=='true'||!key)return reply({error:'Автоматический рейтинг пока не подключён'},503)
  const {data:claim,error:claimError}=await admin.rpc('ascension_rank_claim',{p_user:user.id,p_riot_id:link.riotId,p_region:link.region})
  if(claimError)return reply({error:'Не удалось обновить рейтинг'},503)
  if(!claim.allowed)return reply({rank:claim.rank||null,message:'Обновление доступно раз в 15 минут'})
  const rank=await fetchRank(link,key)
  const {error:saveError}=await admin.rpc('ascension_rank_store',{p_user:user.id,p_riot_id:link.riotId,p_region:link.region,p_rank:rank,p_claim:claim.claim})
  if(saveError)return reply({error:'Привязка изменилась или сохранение не удалось'},409)
  return reply({rank})
 }catch{return reply({error:'Не удалось получить рейтинг. Попробуй позже.'},502)}
})
