const url = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const supabaseConfigured = Boolean(url && key)
const storageKey = 'ascension.supabase.session'

function readSession() {
  try { return JSON.parse(localStorage.getItem(storageKey) || 'null') } catch { return null }
}
function writeSession(value) {
  if (value) localStorage.setItem(storageKey, JSON.stringify(value))
  else localStorage.removeItem(storageKey)
}
async function request(path, { method='GET', body, token, headers={} } = {}) {
  if (!supabaseConfigured) throw new Error('Supabase не настроен: добавь переменные окружения проекта.')
  const response = await fetch(url + path, {
    method,
    headers: {
      apikey: key,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  const raw = await response.text()
  let result
  try { result = raw ? JSON.parse(raw) : null } catch { result = raw }
  if (!response.ok) throw new Error(result?.msg || result?.message || result?.error_description || result?.error || 'Ошибка Supabase (' + response.status + ')')
  return result
}
export const supabase = {
  async signInWithOtp(email, redirectTo=location.origin) {
    return request('/auth/v1/otp?redirect_to=' + encodeURIComponent(redirectTo), { method:'POST', body:{ email:String(email).trim(), create_user:true } })
  },
  async signInWithGoogle(redirectTo=location.origin) {
    location.assign(url + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(redirectTo))
  },
  async exchangeCode(code) {
    const session = await request('/auth/v1/token?grant_type=pkce', { method:'POST', body:{ auth_code:code } })
    writeSession(session); return session
  },
  async refreshSession(session) {
    if (!session?.refresh_token) return null
    const next = await request('/auth/v1/token?grant_type=refresh_token', { method:'POST', body:{ refresh_token:session.refresh_token } })
    writeSession(next); return next
  },
  async getSession() {
    let session=readSession()
    if (session?.expires_at && session.expires_at*1000 < Date.now()+60000) {
      try { session=await this.refreshSession(session) } catch { writeSession(null); session=null }
    }
    return session
  },
  async signOut() {
    const session=await this.getSession()
    if(session?.access_token) await request('/auth/v1/logout',{method:'POST',token:session.access_token})
    writeSession(null)
  },
  async selectSnapshot() {
    const session=await this.getSession()
    if(!session?.access_token) throw new Error('Войди в аккаунт')
    const rows=await request('/rest/v1/snapshots?select=revision,snapshot,updated_at&limit=1',{token:session.access_token})
    return rows?.[0] || null
  },
  async saveSnapshot(revision,snapshot) {
    const session=await this.getSession()
    if(!session?.access_token) throw new Error('Войди в аккаунт')
    const row={user_id:session.user.id,revision:revision+1,snapshot,updated_at:new Date().toISOString()}
    const response=await fetch(url+'/rest/v1/snapshots?on_conflict=user_id',{
      method:'POST',
      headers:{apikey:key,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=representation'},
      body:JSON.stringify(row),
    })
    if(!response.ok) throw new Error('Не удалось сохранить облачную копию ('+response.status+')')
    return (await response.json())[0]
  },
  async getProfile() {
    const session=await this.getSession()
    if(!session?.access_token) throw new Error('Войди в аккаунт')
    const rows=await request('/rest/v1/profiles?select=*&limit=1',{token:session.access_token})
    return rows?.[0] || null
  },
}
