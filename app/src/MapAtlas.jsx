import React,{useEffect,useMemo,useRef,useState} from 'react'
import {Map as MapIcon, MapPin, Search, Minus, Plus, Maximize, RefreshCw, X} from 'lucide-react'
import {ACTIVE,ARCHIVE} from './data.js'
import {loadAtlas} from './mapAtlas.js'

const toneFor = type => ({A:'#ff9b9d',B:'#79d6ff',C:'#dfb4ff',Mid:'#ffd890',AttackerSide:'#ffc18a',DefenderSide:'#9de5bf'}[type]||'#c4cce1')
const maxZoom=2.5
const minZoom=1
const smallScreen=()=>window.matchMedia('(max-width:767px)').matches

export function MapAtlas(){
  const [name,setName]=useState(ACTIVE[0])
  const [language,setLanguage]=useState('en-US')
  const [catalog,setCatalog]=useState(null)
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [revision,retry]=useState(0)
  const [query,setQuery]=useState('')
  const [group,setGroup]=useState('')
  const [activeBlock,setActiveBlock]=useState(null)
  const [selected,setSelected]=useState(null)
  const [zoom,setZoom]=useState(()=>smallScreen()?1.75:1)
  const [broken,setBroken]=useState(false)
  const [loaded,setLoaded]=useState(false)
  const [ratio,setRatio]=useState(1)
  const viewport=useRef(null)
  const stage=useRef(null)
  useEffect(()=>{
    let cancelled=false
    setLoading(true);setError('');setCatalog(null);setGroup('');setActiveBlock(null);setQuery('');setSelected(null);setBroken(false);setLoaded(false)
    loadAtlas(language).then(result=>{
      if(!cancelled){setCatalog(result);setLoading(false)}
    }).catch(()=>{
      if(!cancelled){setLoading(false);setError('Не удалось загрузить схемы карт. Проверь подключение к интернету и попробуй снова.')}
    })
    return()=>{cancelled=true}
  },[language,revision])
  const map=catalog?.[name]
  const groups=useMemo(()=>[...new Map((map?.positions||[]).map(p=>[p.type,p.group])).entries()],[map])
  const blocks=useMemo(()=>{
    const defs=[['A','A Site'],['B','B Site'],['C','C Site'],['Mid','Mid'],['DefenderSide','CT Spawn'],['AttackerSide','T Spawn']]
    return defs.map(([key,label])=>({key,label,count:(map?.positions||[]).filter(p=>p.type===key).length})).filter(x=>x.count>0)
  },[map])
  const blockPositions=useMemo(()=>activeBlock?(map?.positions||[]).filter(p=>p.type===activeBlock):[],[map,activeBlock])
  const positions=useMemo(()=>{
    const search=query.trim().toLocaleLowerCase()
    return (activeBlock?blockPositions:(map?.positions||[])).filter(p=>(!group||p.type===group)&&(!search||p.text.toLocaleLowerCase().includes(search)))
  },[map,group,query,activeBlock,blockPositions])
  const selectMap=next=>{
    if(next===name)return
    setName(next);setGroup('');setActiveBlock(null);setQuery('');setSelected(null);setBroken(false);setLoaded(false);setRatio(1)
    setZoom(smallScreen()?1.75:1)
  }
  useEffect(()=>{
    const el=viewport.current
    if(el){el.scrollLeft=Math.max(0,(el.scrollWidth-el.clientWidth)/2);el.scrollTop=0}
  },[name,language,loaded])
  useEffect(()=>{
    if(!group||!loaded||!map)return
    const points=map.positions.filter(p=>p.type===group)
    if(!points.length)return
    const x=points.reduce((sum,p)=>sum+p.x,0)/points.length
    const y=points.reduce((sum,p)=>sum+p.y,0)/points.length
    const el=viewport.current,canvas=stage.current
    if(el&&canvas)el.scrollTo({left:Math.max(0,x*canvas.clientWidth-el.clientWidth/2),top:Math.max(0,y*canvas.clientHeight-el.clientHeight/2),behavior:'smooth'})
  },[group,zoom,loaded,map])
  function focusPosition(p){
    setSelected(p.id)
    const el=viewport.current, canvas=stage.current
    if(el&&canvas){
      if(smallScreen())el.scrollIntoView({block:'nearest',behavior:'auto'})
      el.scrollTo({left:Math.max(0,p.x*canvas.clientWidth-el.clientWidth/2),top:Math.max(0,p.y*canvas.clientHeight-el.clientHeight/2),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
    }
  }
  const changeZoom=delta=>setZoom(z=>Math.max(minZoom,Math.min(maxZoom,z+delta)))
  const mapOptions=(maps)=>maps.map(m=><button key={m} className="atlas-map-button" aria-pressed={name===m} onClick={()=>selectMap(m)}>{m}</button>)
  return <section className="atlas-page">
    <article className="panel atlas-selector">
      <div className="atlas-selector-row"><span>Рейтинговые</span><div className="atlas-map-list">{mapOptions(ACTIVE)}</div></div>
      <div className="atlas-selector-row"><span>Остальные</span><div className="atlas-map-list">{mapOptions(ARCHIVE)}</div></div>
    </article>
    <div className="atlas-layout">
      <article className="panel atlas-view">
        <header className="atlas-map-head"><div className="atlas-map-title"><MapIcon size={22}/><h2>{name}</h2></div>
          <div className="atlas-language" aria-label="Язык позиций">
            <button type="button" aria-pressed={language==='en-US'} onClick={()=>setLanguage('en-US')}>EN</button>
            <button type="button" aria-pressed={language==='ru-RU'} onClick={()=>setLanguage('ru-RU')}>RU</button>
          </div>
          <div className="atlas-zoom" aria-label="Масштаб карты">
            <button className="btn icon-btn" aria-label="Уменьшить" disabled={zoom<=minZoom} onClick={()=>changeZoom(-.25)}><Minus/></button>
            <b>{Math.round(zoom*100)}%</b>
            <button className="btn icon-btn" aria-label="Увеличить" disabled={zoom>=maxZoom} onClick={()=>changeZoom(.25)}><Plus/></button>
            <button className="btn icon-btn" aria-label="Вписать карту" title="Вписать карту" onClick={()=>setZoom(1)}><Maximize/></button>
          </div>
        </header>
        {loading?<div className="atlas-empty" role="status"><MapIcon/><p>Загружаем схему и позиции…</p></div>:
          error?<div className="atlas-empty" role="alert"><p>{error}</p><button className="btn" onClick={()=>retry(r=>r+1)}><RefreshCw/> Повторить</button></div>:
          !map?<div className="atlas-empty"><MapIcon/><p>Схема этой карты пока недоступна в каталоге.</p></div>:
          <div className="atlas-viewport" ref={viewport} tabIndex={0} aria-label={'Схема '+name+' с позициями'}>
            <div className="atlas-stage" ref={stage} style={{width:'calc(min(100%, 68dvh) * '+zoom+')',aspectRatio:ratio}}>
              {!broken?<img key={name+'-'+language} className="atlas-image" src={map.image} alt={'Мини-карта '+name} draggable={false}
                onLoad={e=>{setRatio(e.currentTarget.naturalWidth/e.currentTarget.naturalHeight);setLoaded(true)}} onError={()=>setBroken(true)}/>:<div className="atlas-image-error"><MapIcon/><p>Схема не загрузилась.</p><button className="btn" onClick={()=>{setBroken(false);setLoaded(false)}}>Повторить</button></div>}
              {loaded&&!broken&&activeBlock&&positions.map(p=><button type="button" className={'atlas-marker'+(selected===p.id?' atlas-marker-selected':'')}
                key={p.id} style={{left:p.x*100+'%',top:p.y*100+'%','--marker-tone':toneFor(p.type)}} title={p.text}
                aria-label={p.text} aria-pressed={selected===p.id} onClick={()=>setSelected(selected===p.id?null:p.id)}>
                <span className="atlas-dot"/><span className="atlas-marker-text">{p.region}</span>
              </button>)}
            </div>
          </div>}
        <div className="atlas-map-foot"><span>Нажми на зону A, B или Mid, чтобы приблизить её. Прокручивай для осмотра.</span><a href="https://valorant-api.com/" target="_blank" rel="noreferrer">Данные: Valorant-API</a></div>
      </article>
      <article className="panel atlas-positions">
        <div className="atlas-positions-title">
          {activeBlock
            ? <button className="atlas-back" onClick={()=>{setActiveBlock(null);setQuery('');setSelected(null)}}>← Все блоки</button>
            : <h2><MapPin size={18}/> Блоки карты</h2>}
          <span>{activeBlock?positions.length+' позиций':blocks.length+' блоков'}</span>
        </div>
        {!activeBlock ? <>
          <p className="atlas-block-hint">Выбери крупную область карты, чтобы открыть её позиции.</p>
          <div className="atlas-block-grid">
            {blocks.map(b=><button key={b.key} className="atlas-block-card" style={{'--marker-tone':toneFor(b.key)}} onClick={()=>{setActiveBlock(b.key);setGroup('');setQuery('');setSelected(null);setZoom(2.25)}}>
              <span className="atlas-block-name">{b.label}</span><span className="atlas-block-count">{b.count} позиций</span><span className="atlas-block-open">Открыть область ↗</span>
            </button>)}
          </div>
        </> : <>
          <div className="atlas-active-block" style={{'--marker-tone':toneFor(activeBlock)}}>{blocks.find(b=>b.key===activeBlock)?.label}</div>
          <label className="atlas-search"><Search size={17}/><input aria-label="Поиск позиции" placeholder="Поиск внутри блока" value={query} onChange={e=>{setQuery(e.target.value);setSelected(null)}}/>{query&&<button type="button" aria-label="Очистить" onClick={()=>setQuery('')}><X size={15}/></button>}</label>
          <div className="atlas-position-list">
            {positions.map(p=><button key={p.id} className="atlas-position" style={{'--marker-tone':toneFor(p.type)}} aria-pressed={selected===p.id} onClick={()=>setSelected(selected===p.id?null:p.id)}><span className="atlas-list-dot"/>{p.region}</button>)}
            {!positions.length&&<p className="atlas-no-positions">В этом блоке пока нет позиций.</p>}
          </div>
        </>}
      </article>
    </div>
  </section>
}
