import React, { useState } from 'react'
import { Trophy, Star, Lock, Check, Compass, Target, Users, Shield, X } from 'lucide-react'
import { ROLES, benchOf, selectPoolAgent } from './data'
import { ACHIEVEMENTS, CATEGORIES, RARITIES, achievementProgress, achievementCount, mainsOf } from './achievements'
import { Pic } from './views'

const icons = [Trophy, Compass, Target, Users, Shield]
const rarity = ['#b2bfd2','#65cffa','#bc8cff','#ffce71']
const categories = ['Мастерство','Исследование','Специализация','Коллекция','Мейны']
export function Achievements({data}) {
  const [category,setCategory] = useState('all')
  const [rank,setRank] = useState('all')
  const [status,setStatus] = useState('all')
  const count = achievementCount(data)
  const list = achievementProgress(data).filter(a=>
    (category==='all'||a.category===Number(category)) &&
    (rank==='all'||a.rarity===Number(rank)) &&
    (status==='all'|| Boolean(data.achievements?.[a.id])===(status==='done')))
  return <section className="stack">
    <div className="panel achievement-summary">
      <div><Trophy size={30}/><div><h2>Достижения</h2><p>Путь к абсолютному мастерству</p></div></div>
      <div className="achievement-total"><b>{count}<small> / {ACHIEVEMENTS.length}</small></b><span>{Math.round(count/ACHIEVEMENTS.length*100)}%</span></div>
      <div className="bar"><i style={{width:count/ACHIEVEMENTS.length*100+'%'}}/></div>
    </div>
    <div className="achievement-filters">
      <label>Категория<select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">Все категории</option>{CATEGORIES.map((c,i)=><option value={i} key={c}>{categories[i]}</option>)}</select></label>
      <label>Редкость<select value={rank} onChange={e=>setRank(e.target.value)}><option value="all">Все редкости</option>{RARITIES.map((r,i)=><option value={i} key={r}>{r}</option>)}</select></label>
      <label>Статус<select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Все</option><option value="done">Полученные</option><option value="locked">Не полученные</option></select></label>
    </div>
    <div className="achievement-grid">{list.map(a=>{
      const at = data.achievements?.[a.id], Icon = icons[a.category]
      const value = at?a.target:a.value
      return <article key={a.id} className={'panel achievement-card '+(at?'achievement-earned':'achievement-locked')} style={{'--rarity':rarity[a.rarity]}}>
        <div className="achievement-top"><span className="achievement-icon"><Icon size={28}/></span><div><small>{RARITIES[a.rarity]} · {categories[a.category]}</small><h2>{a.name}</h2></div>{at?<Check size={18}/>:<Lock size={16}/>}</div>
        <p>{a.description}</p>
        <div className="achievement-progress"><div className="bar"><i style={{width:100*value/a.target+'%'}}/></div><span>{Number(value.toFixed(1))}/{a.target}</span></div>
        <small>{at?'Получено '+new Date(at).toLocaleDateString('ru-RU'):'Не получено'}</small>
      </article>
    })}</div>
    {!list.length&&<div className="panel empty">Нет достижений по выбранным фильтрам</div>}
  </section>
}

export function MainsEditor({data,save,cancel}) {
  const [draft,setDraft] = useState(()=>ROLES.map(r=>({
    main:mainsOf(data).find(n=>r.agents.includes(n))||'',
    bench:benchOf(data).find(n=>r.agents.includes(n))||''
  })))
  const [slots,setSlots] = useState(()=>ROLES.map(()=> 'main'))
  const update=(i,slot,name)=>setDraft(old=>old.map((pair,j)=>i===j?selectPoolAgent(pair,slot,name):pair))
  const count=draft.reduce((n,p)=>n+Number(Boolean(p.main))+Number(Boolean(p.bench)),0)
  return <>
    <h2 id="modal-title">Мой пул <small className="pool-count">{count}/8</small></h2>
    <p>Выбери мейна и, при желании, запасного агента (Bench) для каждой роли. Оценки и история не изменятся.</p>
    <div className="mains-editor">{ROLES.map((r,i)=>{
      const pair=draft[i], slot=slots[i]
      return <section key={r.id} className="main-role" style={{'--tone':r.color}}>
        <h3>{r.singular}</h3>
        <div className="pool-slots" role="group" aria-label={'Состав: '+r.singular}>
          {[['main','Мейн'],['bench','Bench']].map(([key,label])=><button type="button" className={'pool-slot '+key} key={key} aria-pressed={slot===key} disabled={key==='bench'&&!pair.main} onClick={()=>setSlots(old=>old.map((s,j)=>i===j?key:s))}>
            <span><Star size={13} fill={key==='main'?'currentColor':'none'}/>{label}</span>
            <b>{pair[key]||'Не выбран'}</b>
          </button>)}
        </div>
        <div className="main-options">{r.agents.map(name=><button type="button" className="main-option" aria-pressed={pair[slot]===name} disabled={slot==='bench'&&pair.main===name} key={name} onClick={()=>update(i,slot,name)}>
          <Pic name={name}/><span>{name}</span>{pair.main===name?<Star size={13} fill="currentColor" className="star"/>:pair.bench===name?<Star size={13} className="bench-star"/>:null}
        </button>)}</div>
        {slot==='bench'&&pair.bench&&<button type="button" className="bench-clear" onClick={()=>update(i,'bench','')}><X size={14}/> Убрать из Bench</button>}
      </section>
    })}</div>
    <div className="actions right"><button className="btn" onClick={cancel}>Отмена</button><button className="btn primary" disabled={draft.some(p=>!p.main)} onClick={()=>save(draft.map(p=>p.main),draft.map(p=>p.bench).filter(Boolean))}><Check size={16}/> Сохранить состав</button></div>
  </>
}

export function AchievementNotice({items,close}) {
  if(!items.length)return null
  return <div className="achievement-notice" role="status" style={{'--rarity':rarity[items[0].rarity]}}>
    <Trophy size={26}/><div><small>ДОСТИЖЕНИЕ ПОЛУЧЕНО {items.length>1?' · +'+items.length:''}</small><b>{items[0].name}{items.length>1?' и ещё '+(items.length-1):''}</b><a href="#achievements">Все достижения ↗</a></div>
    <button className="icon-btn" onClick={close} aria-label="Закрыть уведомление"><X size={17}/></button>
  </div>
}

