import {createClient} from '@supabase/supabase-js'
export const supabase = createClient('https://mgzsskoigfuxdecyadsr.supabase.co','sb_publishable_NIaHjVc40hp6y24u9i45Dg_0CbplIGW',{
 auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
})
export const unwrap=({data,error})=>{if(error){if(error.code==='40001')error.status=409;throw error}return data}
export const rpc=async(name,args={})=>unwrap(await supabase.rpc(name,args))
export const redirectURL=()=>location.origin+location.pathname
export const userInfo=u=>u?{id:u.id,nickname:u.user_metadata?.nickname||u.user_metadata?.full_name||'Игрок Ascension',createdAt:u.created_at}:null
