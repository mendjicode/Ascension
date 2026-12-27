import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabaseConfigured = Boolean(url && publishableKey)
export const supabase = supabaseConfigured
  ? createClient(url, publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
      global: { headers: { 'X-Client-Info': 'ascension-web' } },
    })
  : null

export function requireSupabase() {
  if (!supabase) throw new Error('Supabase не настроен. Добавь VITE_SUPABASE_URL и VITE_SUPABASE_PUBLISHABLE_KEY.')
  return supabase
}
