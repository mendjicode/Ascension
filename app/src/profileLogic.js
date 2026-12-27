export const cleanRiotId=value=>{
 if(value===undefined||value===null||value==='')return ''
 if(typeof value!=='string')throw Error('Некорректный Riot ID')
 const parts=value.trim().split('#').map(s=>s.trim())
 if(parts.length!==2||parts[0].length<3||parts[0].length>16||parts[1].length<3||parts[1].length>5||!/[\p{L}\p{N}]/u.test(parts[0])||!/^[\p{L}\p{N} _.-]+$/u.test(parts[0])||!/^[\p{L}\p{N}]+$/u.test(parts[1]))throw Error('Riot ID: имя (3–16 символов) и тег (3–5), например Neon#EUW')
 return parts.join('#')
}
export function cropRect(w,h,zoom=1,x=0,y=0){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw Error('Некорректный размер изображения')
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
 const size=Math.min(w,h)/clamp(Number(zoom)||1,1,4)
 return {sx:(w-size)*(clamp(Number(x)||0,-1,1)+1)/2,sy:(h-size)*(clamp(Number(y)||0,-1,1)+1)/2,size}
}
export function passwordIssue(current,next,repeat){
 if(!current)return 'Введи текущий пароль'
 if(next.length<8)return 'Новый пароль должен содержать минимум 8 символов'
 if(next===current)return 'Новый пароль должен отличаться от текущего'
 if(next!==repeat)return 'Пароли не совпадают'
 return ''
}
