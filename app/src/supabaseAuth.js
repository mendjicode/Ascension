import {useEffect,useState} from 'react'
import {supabase,unwrap,redirectURL} from './supabase.js'
export function useSupabaseAuth(){
 const [state,setState]=useState({loading:true,user:null,recovery:false,error:''})
 useEffect(()=>{
  let alive=true
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
   if(!alive)return
   setState(s=>({loading:false,user:session?.user||null,recovery:event==='PASSWORD_RECOVERY'||(!!session&&s.recovery),error:''}))
  })
  supabase.auth.getSession().then(({error})=>{if(alive&&error)setState(s=>({...s,loading:false,error:error.message}))}).catch(error=>{if(alive)setState(s=>({...s,loading:false,error:error.message}))})
  return()=>{alive=false;subscription.unsubscribe()}
 },[])
 return {...state,async submit(mode,email,password){
  if(mode==='register'){const result=unwrap(await supabase.auth.signUp({email,password,options:{emailRedirectTo:redirectURL()}}));return result.session?'':'Проверь почту и подтверди регистрацию.'}
  if(mode==='reset'){unwrap(await supabase.auth.resetPasswordForEmail(email,{redirectTo:redirectURL()}));return 'Если аккаунт существует, письмо для восстановления отправлено.'}
  if(mode==='recovery'){unwrap(await supabase.auth.updateUser({password}));setState(s=>({...s,recovery:false}));return ''}
  unwrap(await supabase.auth.signInWithPassword({email,password}));return ''
 }}
}
