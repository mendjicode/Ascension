import { useCallback, useEffect, useState } from 'react'
import { requireSupabase, supabase, supabaseConfigured } from './supabase.js'

/** Isolated Supabase Auth adapter; legacy Cloudflare auth stays active until cutover. */
export function useSupabaseAuth() {
  const [session, setSession] = useState(null)
  const [status, setStatus] = useState(supabaseConfigured ? 'checking' : 'unconfigured')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) return
    let alive = true
    supabase.auth.getSession().then(({ data, error: authError }) => {
      if (!alive) return
      if (authError) { setError(authError.message); setStatus('error') }
      else { setSession(data.session); setStatus(data.session ? 'authenticated' : 'guest') }
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return
      setSession(nextSession)
      setStatus(nextSession ? 'authenticated' : 'guest')
      setError('')
    })
    return () => { alive = false; listener.subscription.unsubscribe() }
  }, [])

  const signInWithEmail = useCallback(async (email, redirectTo = window.location.origin) => {
    setError('')
    const { error: authError } = await requireSupabase().auth.signInWithOtp({
      email: String(email).trim(), options: { emailRedirectTo: redirectTo },
    })
    if (authError) { setError(authError.message); throw authError }
    return true
  }, [])

  const signInWithGoogle = useCallback(async (redirectTo = window.location.origin) => {
    setError('')
    const { error: authError } = await requireSupabase().auth.signInWithOAuth({
      provider: 'google', options: { redirectTo },
    })
    if (authError) { setError(authError.message); throw authError }
  }, [])

  const signOut = useCallback(async () => {
    const { error: authError } = await requireSupabase().auth.signOut()
    if (authError) { setError(authError.message); throw authError }
  }, [])

  return { session, user: session?.user ?? null, status, error, configured: supabaseConfigured, signInWithEmail, signInWithGoogle, signOut }
}
