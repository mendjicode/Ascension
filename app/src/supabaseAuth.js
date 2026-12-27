import { useCallback, useEffect, useState } from 'react'
import { requireSupabase, supabase, supabaseConfigured } from './supabase.js'

export function useSupabaseAuth() {
  const [session,setSession]=useState(null)
  const [status,setStatus]=useState(supabaseConfigured?'checking':'unconfigured')
  const [error,setError]=useState('')
  useEffect(()=>{
    let alive=true
    const init=async()=>{
      try {
        const redirected=requireSupabase().acceptRedirectSession()
        if(redirected){
          history.replaceState({},'',location.pathname+location.search)
          if(alive){setSession(redirected);setStatus('authenticated')}
          return
        }
        const current=await requireSupabase().getSession()
        if(alive){setSession(current);setStatus(current?'authenticated':'guest')}
      } catch(e){if(alive){setError(e.message);setStatus('error')}}
    }
    if(supabaseConfigured)init()
    return()=>{alive=false}
  },[])
  const signInWithEmail=useCallback(async(email,redirectTo=location.origin)=>{
    setError('')
    try{await requireSupabase().signInWithOtp(email,redirectTo);return true}
    catch(e){setError(e.message);throw e}
  },[])
  const signInWithGoogle=useCallback(async(redirectTo=location.origin)=>{
    setError('')
    try{return await requireSupabase().signInWithGoogle(redirectTo)}
    catch(e){setError(e.message);throw e}
  },[])
  const signOut=useCallback(async()=>{
    try{await requireSupabase().signOut();setSession(null);setStatus('guest')}
    catch(e){setError(e.message);throw e}
  },[])
  return {session,user:session?.user??null,status,error,configured:supabaseConfigured,signInWithEmail,signInWithGoogle,signOut}
}
