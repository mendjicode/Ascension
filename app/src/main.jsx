import {rpc,supabase} from './supabase.js'
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Download, Settings2, X, Menu, Check, AlertTriangle, Grid2X2, Users, Trophy, BookOpen, Map as MapIcon } from 'lucide-react'
import { statistics, ACTIVE, KEY, STORAGE_KEY, getScore, validateData, changeScore, validateBench } from './data'
import { unlockAchievements, validateMains } from './achievements'
import { Achievements, MainsEditor, AchievementNotice } from './progression'
import { openData, commit, readPreferences, PREFERENCES } from './storage'
import {
  names,
  NAV,
  Sidebar,
  Scope,
  Overview,
  Roster,
  Agent,
  Stats,
  Activity,
  Backup,
  Editor,
  Graphics,
  Bench,
} from './views'
import { Gallery, Reward, MonitorReadout } from './effects/Effects'
import { engine } from './effects/renderer'
import { stageOf, direction } from './showcase/profiles'
import { EvolutionNotice } from './showcase/AgentShowcase'
import {migrateCommunity,cleanCommunity} from './community.js'
import {packBackup,restoreMedia,setMediaScope,copyGuestMedia} from './media.js'
import {useCloud} from './cloud.js'
import {useSupabaseAuth} from './supabaseAuth.js'
import {Notes,Workshop,Profile,PublicProfile,Welcome} from './CommunityViews.jsx'
import './style.css'
import './effects/effects.css'
import "./showcase/showcase.css"
import "./mobile.css"
import "./community.css"
import './mapAtlas.css'
import { MapAtlas } from './MapAtlas.jsx'
import { installButtonPulse } from "./buttonPulse.js"

const guestStorage = { getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }
const pageNames = {
  ...Object.fromEntries(NAV.map(([key, label]) => [key, label])),
  matrix: 'Матрица мастерства',
  player: 'Публичный профиль',
  history: 'История изменений',
  agent: 'Профиль агента',
  benchmark: 'Тест производительности',
}
function route() {
  const hash = location.hash.slice(1)
  if (/^workshop\/[a-zA-Z0-9_-]{1,120}$/.test(hash)) return {page:'workshop',id:hash.slice(9)}
  if (/^player\/[a-zA-Z0-9_-]{1,120}$/.test(hash)) return {page:'player',id:hash.slice(7)}
  if (hash.startsWith('agent/')) {
    try {
      const agent = decodeURIComponent(hash.slice(6))
      if (names.includes(agent)) return { page: 'agent', agent }
    } catch {}
  }
  return { page: Object.hasOwn(pageNames, hash) && hash !== 'agent' ? hash : 'matrix' }
}
function Modal({ children, close, big, warning }) {
  const root = useRef()
  useLayoutEffect(() => {
    const before = document.activeElement,
      body = document.body,
      scroll = body.style.overflow
    body.style.overflow = 'hidden'
    root.current.querySelector('.closer').focus()
    function keys(e) {
      if (e.key !== 'Tab') return
      const options = root.current.querySelectorAll('button,textarea,input,select')
      const first = options[0],
        last = options[options.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', keys)
    return () => {
      document.removeEventListener('keydown', keys)
      body.style.overflow = scroll
      before?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <div
      data-output="dialog"
      className="modal-mask"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section
        className={'modal ' + (big ? 'wide' : '')}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        ref={root}
        data-clip
      >
        <button className="closer" aria-label="Закрыть" onClick={close}>
          <X size={21} />
        </button>
        {children}
        {warning && <div className="bad">{warning}</div>}
      </section>
    </div>
  )
}
function App({user,onExitGuest}) {
  const storage = user ? {getItem:k=>localStorage.getItem('ascension-account:'+user.id+':'+k),setItem:(k,v)=>localStorage.setItem('ascension-account:'+user.id+':'+k,v)} : guestStorage

  const [snapshot, setSnapshot] = useState(() => {const s=openData(storage);return {...s,data:migrateCommunity(s.data)}})
  const { data, raw, error, damaged } = snapshot
  const [prefs, setPrefs] = useState(() => readPreferences(storage))
  useEffect(() => installButtonPulse(prefs.quiet), [prefs.quiet])
  const [loc, setLoc] = useState(route)
  const { page, agent } = loc
  const [maps, setMaps] = useState(ACTIVE),
    [role, setRole] = useState('all'),
    [query, setQuery] = useState('')
  const [dialog, setDialog] = useState(),
    [reward, setReward] = useState(),
    [level, setLevel] = useState(8),
    [toast, setToast] = useState(),
    [menu, setMenu] = useState(false),
    [warning, setWarning] = useState('')
  // Temporary UI event only. A scope switch or JSON restore is not a promotion.
  const [evolution,setEvolution] = useState(null)
  const [unlocked, setUnlocked] = useState([])
  const say = (text, bad = false) => setToast({ text, bad })
  const close = () => {
    setDialog(null)
    setWarning('')
  }
  const settings = () => {
    setMenu(false)
    setDialog({ type: 'graphics' })
  }
  const edit = (agent, map) => (error ? say(error, true) : setDialog({ type: 'edit', agent, map }))
  const go = (target) => {
    close()
    setReward(null)
    setMenu(false)
    location.hash = target
  }
  const benchFrom = useRef('matrix')
  useEffect(() => {
    function navigate() {
      setEvolution(null)
      close()
      setReward(null)
      setMenu(false)
      setLoc(route())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape') {
        if (reward) setReward(null)
        else if (dialog) close()
        else setMenu(false)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [reward, dialog])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), toast.bad ? 6500 : 2400)
    return () => clearTimeout(id)
  }, [toast])
  useEffect(() => {
    if (error) return
    const next = unlockAchievements(data)
    if (raw && JSON.stringify(next.data) === JSON.stringify(data) && JSON.parse(raw).community) return
    try {
      const saved = commit(storage, raw, next.data, STORAGE_KEY)
      setSnapshot({data:next.data, raw:saved,error:''})
      // Existing progress is recognized quietly on upgrade.
    } catch (e) {
      setSnapshot({...snapshot, error:'Не удалось инициализировать достижения: '+e.message})
    }
  }, [])
  useEffect(() => {
    if (!unlocked.length || reward || dialog) return
    const timer = setTimeout(()=>setUnlocked([]), 6500)
    return ()=>clearTimeout(timer)
  }, [unlocked,reward,dialog])
  useEffect(()=>{
    if(!evolution || reward)return
    if(dialog || evolution.maps!==maps){setEvolution(null);return}
    const timer=setTimeout(()=>setEvolution(null),2200)
    return ()=>clearTimeout(timer)
  },[evolution,reward,dialog,maps])
  const activeEvent=!reward && !dialog && evolution?.maps===maps ? evolution : null
  const scope = reward ? 'reward' : dialog ? 'dialog' : 'page'
  useLayoutEffect(
    () => engine.configure(prefs.quality, prefs.quiet, scope),
    [scope, prefs.quality, prefs.quiet, page],
  )
  useLayoutEffect(() => {
    engine.wake()
  })
  function update(diff) {
    const value = { ...prefs, ...diff }
    setPrefs(value)
    try {
      storage.setItem(PREFERENCES, JSON.stringify(value))
    } catch {
      setWarning('Настройки действуют только до закрытия страницы.')
    }
  }
  function persist(next, replace = false) {
    try {
      const result = unlockAchievements(next)
      const saved = commit(storage, replace ? damaged : raw, result.data, STORAGE_KEY)
      setSnapshot({ data: result.data, raw: saved, error: '' })
      setUnlocked(result.newly)
      close()
      return true
    } catch (e) {
      setWarning(
        e.name === 'Error'
          ? e.message
          : 'Запись недоступна. Проверь разрешения и свободное место в браузере.',
      )
      return false
    }
  }
  function saveMains(mains, bench) {
    try {
      const primary = validateMains(mains)
      if (persist({...data,mains:primary,bench:validateBench(bench,primary),mainsConfirmed:true})) say('Состав сохранён')
    } catch(e) {setWarning(e.message)}
  }
  function saveCommunity(value) {
    if(error){say(error,true);return false}
    try{if(persist({...data,community:cleanCommunity(value)}))return true;throw Error('Не удалось сохранить данные. Обнови страницу.')}catch(e){say(e.message,true);return false}
  }
  const cloud=useCloud(data,prefs,async(d,p)=>{
    if(error||!persist(d))return false
    if(p)update({quality:[0,1,2,3].includes(p.quality)?p.quality:1,quiet:p.quiet===true,monitor:p.monitor===true})
    return true
  },user)
  function exitGuest(){onExitGuest()}
  async function importGuest(){
    const guest=openData(guestStorage)
    if(guest.error){say(guest.error,true);return}
    if(!guest.raw){say('Гостевого сохранения нет',true);return}
    if(confirm('Скопировать гостевой прогресс в этот аккаунт? Текущая копия аккаунта будет заменена, включая облачную при активной синхронизации. Гостевая копия сохранится.')) {
      try{const d=migrateCommunity(guest.data);await copyGuestMedia(d,user.id);if(persist(d)){update(readPreferences(guestStorage));say('Гостевой прогресс скопирован. Проверь облачную синхронизацию.')}}catch(e){say(e.message,true)}
    }
  }
  function save(name, map, value) {
    const prev = getScore(data, name, map)
    const next = changeScore(data,name,map,value)
    if (!persist(next)) return
    const before = stageOf(statistics(data,[name],maps).average)
    const after = stageOf(statistics(next,[name],maps).average)
    const change = direction(before,after)
    setEvolution(change ? {agent:name,maps,change} : null)
    if (value > prev) setReward({ agent: name, map, tier: value })
    else say('Сохранено локально')
  }
  async function download(damagedOnly = false) {
    try {
    const original = damagedOnly === true && typeof damaged === 'string'
    const a = document.createElement('a')
    const blob=new Blob([original ? damaged : JSON.stringify(await packBackup(data,prefs), null, 2)], {type:'application/json'})
    if(blob.size>150*1024*1024)throw Error('Копия превышает 150 МБ. Уменьши объём медиа или используй облако.')
    a.href=URL.createObjectURL(blob)
    a.download =
      (original ? 'agent-mastery-unreadable-' : 'agent-mastery-') +
      new Date().toISOString().slice(0, 10) +
      '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    } catch(e){say(e.message,true)}
  }
  async function load(file) {
    try {
      if (file.size > 150 * 1024 * 1024) throw Error('Файл больше 150 МБ')
      const obj=JSON.parse(await file.text())
      const next = migrateCommunity(validateData(obj))
      setDialog({ type: 'import', next, archive:obj.mediaArchive, graphics:obj.graphics })
    } catch (e) {
      say(e instanceof SyntaxError ? 'Ошибка чтения JSON' : e.message, true)
    }
  }
  const problem = error || warning
  const context = { data, maps, edit }
  const hasScope = ['matrix', 'agent', 'agents', 'stats'].includes(page)
  return (
    <>
      <Sidebar {...{ page, agent, data, maps, settings, problem }} user={cloud.session?.user} open={menu} close={() => setMenu(false)} editMains={()=>{setMenu(false); if(error) say(error,true);else setDialog({type:"mains"})}} />
      <main data-still={prefs.quiet || !!dialog || !!reward}>
        <header>
          <button
            className="menu-toggle btn icon-btn"
            aria-label="Открыть меню"
            onClick={() => setMenu(true)}
          >
            <Menu />
          </button>
          <h1>{pageNames[page]}</h1>
          {hasScope && <Scope maps={maps} setMaps={setMaps} />}
          <div className="top-actions">
            <button className="btn export" aria-label="Экспорт JSON" title="Экспорт JSON" onClick={download}>
              <Download />
              <span>Экспорт JSON</span>
            </button>
            <button
              className="btn icon-btn"
              aria-label="Настройки графики"
              title="Настройки графики"
              onClick={settings}
            >
              <Settings2 />
            </button>
          </div>
        </header>
        {error && (
          <div className="bad panel" role="alert">
            {error} <a href="#backup">Мои данные</a>
            {typeof damaged === 'string' && (
              <div className="actions">
                <button className="btn" onClick={() => download(true)}>
                  Скачать исходную запись
                </button>
                <button className="btn" onClick={() => setDialog({ type: 'recover', next: data })}>
                  Включить сохранение
                </button>
              </div>
            )}
          </div>
        )}
        {page === 'matrix' && <Overview {...context} />}
        {['matrix', 'agents'].includes(page) && (
          <Roster
            {...{ ...context, role, setRole, query, setQuery }}
            grid={page === 'matrix'}
            showTier={(i) => {
              setLevel(i)
              go('gallery')
            }}
          />
        )}
        {page === 'agent' && <Agent key={agent} {...context} agent={agent} prefs={prefs} transition={activeEvent?.agent===agent ? activeEvent.change : ''} blocked={!!dialog || !!reward} />}
        {page === 'maps' && <MapAtlas />}
        {page === 'gallery' && <Gallery {...{ level, setLevel, settings, prefs }} onPlay={setReward} />}
        {page === 'stats' && <Stats {...context} />}
        {page === 'achievements' && <Achievements data={data}/>} 
        {page === 'history' && <Activity data={data.history} search />}
        {page === 'notes' && <Notes data={data} save={saveCommunity}/>}
        {page === 'workshop' && (cloud.session?.user ? <Workshop key={loc.id||"workshop"} initialId={loc.id} data={data} save={saveCommunity} cloud={cloud}/> : <section className="community-page"><article className="panel community-empty"><BookOpen size={35}/><h2>Мастерская доступна после входа</h2><p>Войди в аккаунт, чтобы пользоваться раскидками сообщества.</p><button className="btn primary" disabled={!cloud.session?.configured} onClick={exitGuest}>Войти / создать аккаунт</button></article></section>)}
        {page === 'profile' && <Profile data={data} save={saveCommunity} cloud={cloud} download={download} onExitGuest={exitGuest} onImportGuest={user?importGuest:null}/>}
        {page === 'player' && <PublicProfile key={loc.id} id={loc.id}/>}
        {page === 'backup' && (
          <Backup
            {...{ data, download, load, problem, settings }}
            reset={() =>
              setDialog({ type: 'reset', next: { ...data, scores: {}, history: [], notes: {}, achievements: {} } })
            }
          />
        )}
        {page === 'benchmark' && (
          <Bench blocked={!!dialog} exit={() => go(benchFrom.current)} settings={settings} />
        )}
        {activeEvent && <EvolutionNotice {...activeEvent} stage={stageOf(statistics(data,[activeEvent.agent],maps).average)} />}
        <footer>AGENT MASTERY · Неофициальный трекер. Не связан с Riot Games.</footer>
      </main>
      <nav className="mobile-nav" aria-label="Основная навигация">
        {[
          ['matrix','Матрица',Grid2X2],['agents','Агенты',Users],
          ['maps','Карты',MapIcon],['achievements','Награды',Trophy],['workshop','База',BookOpen],
        ].map(([id,label,Icon]) => <a key={id} href={'#'+id} aria-current={(page==='agent'?'agents':page)===id?'page':undefined} onClick={()=>setMenu(false)}><Icon/><span>{label}</span></a>)}
        <button onClick={()=>setMenu(true)} aria-label="Открыть все разделы" aria-expanded={menu}><Menu/><span>Ещё</span></button>
      </nav>
      {dialog && (
        <Modal close={close} warning={warning} big={['edit','mains'].includes(dialog.type)}>
          {dialog.type === 'edit' ? (
            <Editor {...{ data, save, ...dialog }} cancel={close} />
          ) : dialog.type === 'mains' ? (
            <MainsEditor {...{data,cancel:close,save:saveMains}}/>
          ) : dialog.type === 'graphics' ? (
            <Graphics
              {...{ prefs, update }}
              benchmark={() => {
                if (page !== 'benchmark') benchFrom.current = location.hash.slice(1) || 'matrix'
                go('benchmark')
              }}
            />
          ) : (
            <>
              <h2 id="modal-title">
                {dialog.type === 'import'
                  ? 'Загрузить копию?'
                  : dialog.type === 'recover'
                    ? 'Восстановить пустую копию?'
                    : 'Сбросить прогресс?'}
              </h2>
              {dialog.type === 'import' && (
                <p>
                  В копии {Object.keys(dialog.next.scores).length} оценок,{' '}
                  {(dialog.next.community?.notes.length||0)} заметок и {dialog.next.history.length} записей
                  истории.
                </p>
              )}
              <p>
                {dialog.type==='reset'?'Оценки, история и достижения будут сброшены. Заметки и раскидки останутся.':'Текущие данные будут заменены.'}{' '}
                <button className="link" onClick={() => download(!!error)}>
                  {error ? 'Скачать исходную запись' : 'Скачать текущие данные'}
                </button>
              </p>
              <div className="actions right">
                <button className="btn" onClick={close}>
                  Отмена
                </button>
                <button
                  className="btn primary"
                  onClick={async (e) => {
                    const button=e.currentTarget;button.disabled=true
                    try{if(dialog.type==='import')await restoreMedia(dialog.next,dialog.archive);if(persist(dialog.next,raw===undefined)){if(dialog.graphics)update({quality:[0,1,2,3].includes(dialog.graphics.quality)?dialog.graphics.quality:1,quiet:dialog.graphics.quiet===true,monitor:dialog.graphics.monitor===true});say(dialog.type==='reset'?'Прогресс сброшен':'Копия загружена')}}catch(err){setWarning(err.message)}finally{button.disabled=false}
                  }}
                >
                  {dialog.type === 'reset' ? 'Сбросить прогресс' : 'Заменить данные'}
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
      {reward && (
        <Reward item={reward} quality={prefs.quality} quiet={prefs.quiet} onDone={() => setReward(null)} />
      )}
      {prefs.monitor && page !== 'benchmark' && !reward && !dialog && <MonitorReadout />}
      {!reward && !dialog && <AchievementNotice items={unlocked} close={()=>setUnlocked([])}/>}
      {toast && (
        <div className={'toast ' + (toast.bad ? 'bad' : '')} role="status">
          {toast.bad ? <AlertTriangle /> : <Check />}
          {toast.text}
        </div>
      )}
    </>
  )
}
function Root(){
 const auth=useSupabaseAuth()
 const [guest,setGuest]=useState(()=>localStorage.getItem('ascension-entry-mode')==='guest')
 const [access,setAccess]=useState(null)
 useEffect(()=>{let alive=true;setAccess(null);if(!auth.user)return;const id=auth.user.id;const check=()=>rpc('ascension_access').then(a=>{if(alive)setAccess({...a,id})}).catch(e=>{if(alive)setAccess(a=>a?.id===id?a:{id,error:e.message})});check();const timer=setInterval(check,15000);window.addEventListener('focus',check);return()=>{alive=false;clearInterval(timer);window.removeEventListener('focus',check)}},[auth.user?.id])
 function enterGuest(){localStorage.setItem('ascension-entry-mode','guest');setGuest(true);location.hash='matrix'}
 function exitGuest(){localStorage.removeItem('ascension-entry-mode');setGuest(false);location.hash='matrix'}
 useEffect(()=>{if(auth.user){localStorage.removeItem('ascension-entry-mode');setGuest(false)}},[auth.user?.id])
 if(auth.loading)return <main className="welcome-screen"><section className="welcome-card"><h2>ASCENSION</h2><p>Загрузка…</p></section></main>
 if(auth.recovery||(!auth.user&&!guest))return <Welcome auth={auth} onGuest={enterGuest}/>
 if(auth.user&&(!access||access.id!==auth.user.id||access.banned||access.error))return <main className="welcome-screen"><section className="welcome-card"><h2>{access?.banned?'Аккаунт заблокирован':access?.error?'Не удалось проверить доступ':'Проверка доступа…'}</h2>{access?.banned&&<p>Обратись к администрации Ascension.</p>}{access?.error&&<p>{access.error}</p>}<button className="btn" onClick={()=>supabase.auth.signOut({scope:'local'})}>Выйти</button></section></main>
 setMediaScope(auth.user?.id)
 return <App key={auth.user?.id||'guest'} user={auth.user} onExitGuest={exitGuest}/>
}
createRoot(document.getElementById('root')).render(<Root />)


