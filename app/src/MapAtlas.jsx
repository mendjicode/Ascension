import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Map as MapIcon, MapPin, Search, Minus, Plus, Maximize, RefreshCw, X, ArrowLeft, ChevronRight} from 'lucide-react'
import {ACTIVE,ARCHIVE} from './data.js'
import {loadAtlas,buildMapBlocks,blockZoom} from './mapAtlas.js'

const toneFor = type => ({A:'#ff9b9d',B:'#79d6ff',C:'#dfb4ff',Mid:'#ffd890',AttackerSide:'#ffc18a',DefenderSide:'#9de5bf'}[type]||'#c4cce1')
const maxZoom=3.5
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
  const [activeBlock,setActiveBlock]=useState(null)
  const [selected,setSelected]=useState(null)
  const [zoom,setZoom]=useState(1)
  const [broken,setBroken]=useState(false)
  const [loaded,setLoaded]=useState(false)
  const [ratio,setRatio]=useState(1)
  const [size,setSize]=useState({width:0,height:0})
  const viewport=useRef(null)
  const stage=useRef(null)
  useEffect(()=>{
    let cancelled=false
    setLoading(true);setError('');setCatalog(null);setActiveBlock(null);setZoom(1);setQuery('');setSelected(null);setBroken(false);setLoaded(false)
    loadAtlas(language).then(result=>{
      if(!cancelled){setCatalog(result);setLoading(false)}
    }).catch(()=>{
      if(!cancelled){setLoading(false);setError('Не удалось загрузить схемы карт. Проверь подключение к интернету и попробуй снова.')}
    })
    return()=>{cancelled=true}
  },[language,revision])
  const map=catalog?.[name]
  const blocks=useMemo(()=>buildMapBlocks(map?.positions),[map])
  const block=blocks.find(b=>b.key===activeBlock)
  const positions=useMemo(()=>{
    const search=query.trim().toLocaleLowerCase()
    return (block?.points||[]).filter(p=>!search||p.text.toLocaleLowerCase().includes(search))
  },[block,query])
  const baseWidth=Math.min(size.width,size.height*ratio)
  const selectMap=next=>{
    if(next===name)return
    setName(next);setActiveBlock(null);setQuery('');setSelected(null);setBroken(false);setLoaded(false);setRatio(1);setZoom(1)
  }
  useLayoutEffect(()=>{
    const el=viewport.current
    if(!el)return
    const measure=()=>setSize({width:el.clientWidth,height:el.clientHeight})
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(el)
    return()=>observer.disconnect()
  },[map,loading,error])
  const scrollToPoint=(p,behavior='auto')=>{
    const el=viewport.current, canvas=stage.current
    if(!el||!canvas)return
    el.scrollTo({left:canvas.offsetLeft+p.x*canvas.clientWidth-el.clientWidth/2,top:canvas.offsetTop+p.y*canvas.clientHeight-el.clientHeight/2,behavior})
  }
  useLayoutEffect(()=>{
    if(!loaded)return
    scrollToPoint(block?.center||{x:.5,y:.5})
  },[activeBlock,zoom,loaded,size.width,size.height,ratio,name,language])
  function openBlock(b){
    setActiveBlock(b.key);setQuery('');setSelected(null)
    setZoom(blockZoom(b,size.width,size.height,baseWidth,ratio))
    if(smallScreen())viewport.current?.scrollIntoView({block:'nearest',behavior:'smooth'})
  }
  function closeBlock(){
    setActiveBlock(null);setQuery('');setSelected(null);setZoom(1)
  }
  function focusPosition(p){
    setSelected(p.id)
    if(smallScreen())viewport.current?.scrollIntoView({block:'nearest',behavior:'auto'})
    scrollToPoint(p,window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')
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
            <button className="btn icon-btn" aria-label="Вписать карту" title="Вписать карту" onClick={closeBlock}><Maximize/></button>
          </div>
        </header>
        {block&&<div className="atlas-region-bar"><button type="button" className="atlas-back" onClick={closeBlock}><ArrowLeft size={17}/> Все блоки</button><span><ChevronRight size={14}/>{block.label}</span></div>}
        {loading?<div className="atlas-empty" role="status"><MapIcon/><p>Загружаем схему и позиции…</p></div>:
          error?<div className="atlas-empty" role="alert"><p>{error}</p><button className="btn" onClick={()=>retry(r=>r+1)}><RefreshCw/> Повторить</button></div>:
          !map?<div className="atlas-empty"><MapIcon/><p>Схема этой карты пока недоступна в каталоге.</p></div>:
          <div className="atlas-viewport" ref={viewport} tabIndex={0} aria-label={'Схема '+name+' с позициями'}>
            <div className="atlas-stage" ref={stage} style={{width:baseWidth?baseWidth*zoom:'100%',aspectRatio:ratio,marginTop:Math.max(0,(size.height-baseWidth*zoom/ratio)/2)}}>
              {!broken?<img key={name+'-'+language} className="atlas-image" src={map.image} alt={'Мини-карта '+name} draggable={false}
                onLoad={e=>{setRatio(e.currentTarget.naturalWidth/e.currentTarget.naturalHeight);setLoaded(true)}} onError={()=>setBroken(true)}/>:<div className="atlas-image-error"><MapIcon/><p>Схема не загрузилась.</p><button className="btn" onClick={()=>{setBroken(false);setLoaded(false)}}>Повторить</button></div>}
              {loaded&&!broken&&!block&&blocks.map(b=><button type="button" key={b.key}
                className="atlas-map-block" style={{left:'clamp(43px, '+b.anchor.x*100+'%, calc(100% - 43px))',top:'clamp(22px, '+b.anchor.y*100+'%, calc(100% - 22px))','--marker-tone':toneFor(b.key)}}
                title={b.label+' · '+b.count+' позиций'} onClick={()=>openBlock(b)}><span>{b.label}</span><ChevronRight size={13}/></button>)}
              {loaded&&!broken&&block&&positions.map(p=><button type="button" className={'atlas-marker'+(selected===p.id?' atlas-marker-selected':'')+(p.x<.08?' atlas-marker-left':p.x>.92?' atlas-marker-right':'')+(p.y<.06?' atlas-marker-below':'')}
                key={p.id} style={{left:p.x*100+'%',top:p.y*100+'%','--marker-tone':toneFor(p.type)}} title={p.text}
                aria-label={p.text} aria-pressed={selected===p.id} onClick={()=>setSelected(selected===p.id?null:p.id)}>
                <span className="atlas-dot"/><span className="atlas-marker-text">{p.text}</span>
              </button>)}
            </div>
          </div>}
        <div className="atlas-map-foot"><span>{block?'Прокручивай карту для осмотра позиций.':'Нажми на блок прямо на карте, чтобы открыть его позиции.'}</span><a href="https://valorant-api.com/" target="_blank" rel="noreferrer">Данные: Valorant-API</a></div>
      </article>
      <article className="panel atlas-positions">
        <div className="atlas-positions-title">
          {activeBlock
            ? <button className="atlas-back" onClick={closeBlock}>← Все блоки</button>
            : <h2><MapPin size={18}/> Блоки карты</h2>}
          <span>{activeBlock?positions.length+' позиций':blocks.length+' блоков'}</span>
        </div>
        {!activeBlock ? <>
          <p className="atlas-block-hint">Выбери крупную область карты, чтобы открыть её позиции.</p>
          <div className="atlas-block-grid">
            {blocks.map(b=><button key={b.key} className="atlas-block-card" style={{'--marker-tone':toneFor(b.key)}} onClick={()=>openBlock(b)}>
              <span className="atlas-block-name">{b.label}</span><span className="atlas-block-count">{b.count} позиций</span><span className="atlas-block-open">Открыть область ↗</span>
            </button>)}
          </div>
        </> : <>
          <div className="atlas-active-block" style={{'--marker-tone':toneFor(activeBlock)}}>{blocks.find(b=>b.key===activeBlock)?.label}</div>
          <label className="atlas-search"><Search size={17}/><input aria-label="Поиск позиции" placeholder="Поиск внутри блока" value={query} onChange={e=>{setQuery(e.target.value);setSelected(null)}}/>{query&&<button type="button" aria-label="Очистить" onClick={()=>setQuery('')}><X size={15}/></button>}</label>
          <div className="atlas-position-list">
            {positions.map(p=><button key={p.id} className="atlas-position" style={{'--marker-tone':toneFor(p.type)}} aria-pressed={selected===p.id} onClick={()=>focusPosition(p)}><span className="atlas-list-dot"/>{p.text}</button>)}
            {!positions.length&&<p className="atlas-no-positions">Ничего не найдено.</p>}
          </div>
        </>}
      </article>
    </div>
  </section>
}
