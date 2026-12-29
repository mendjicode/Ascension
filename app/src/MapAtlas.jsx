import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Map as MapIcon, MapPin, Search, RefreshCw, X, ArrowLeft, ChevronRight} from 'lucide-react'
import {AtlasZones} from './AtlasZones.jsx'
import {ACTIVE,ARCHIVE} from './data.js'
import {loadAtlas,buildMapBlocks,fitBlockFrame,layoutBlockLabels} from './mapAtlas.js'

const toneFor = type => ({A:'#ff667e',B:'#52bfff',C:'#bf88ff',Mid:'#f5cf54',AttackerSide:'#ff9a4f',DefenderSide:'#61dfa7'}[type]||'#c4cce1')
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
  const [zoomPhase,setZoomPhase]=useState('overview')
  const zoomTimer=useRef(null)
  const [hovered,setHovered]=useState(null)
  const [selected,setSelected]=useState(null)
  const [broken,setBroken]=useState(false)
  const [loaded,setLoaded]=useState(false)
  const [ratio,setRatio]=useState(1)
  const [size,setSize]=useState({width:0,height:0})
  const [fontRevision,setFontRevision]=useState(0)
  useEffect(()=>{
    let active=true
    // Relayout after the actual bold font is ready, including Cyrillic glyphs.
    document.fonts?.load('700 12px Inter','Ящик Платформа Дефолт').catch(()=>{}).then(()=>{if(active)setFontRevision(v=>v+1)})
    return()=>{active=false}
  },[])
  const viewport=useRef(null)
  const mapImage=useRef(null)
  useEffect(()=>{
    let cancelled=false
    setLoading(true);setError('');setCatalog(null);setQuery('');setSelected(null);setBroken(false);setLoaded(false)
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
  const zoomBlock=zoomPhase==='closing'?null:block
  const positions=useMemo(()=>{
    const search=query.trim().toLocaleLowerCase()
    return (block?.points||[]).filter(p=>!search||p.text.toLocaleLowerCase().includes(search))
  },[block,query])
  const frame=useMemo(()=>fitBlockFrame(zoomBlock,size.width,size.height,ratio),[zoomBlock,size.width,size.height,ratio])
  const labels=useMemo(()=>{
    const ctx=document.createElement('canvas').getContext('2d')
    const measure=ctx?(text,font)=>{ctx.font='700 '+font+'px Inter, Arial, sans-serif';return ctx.measureText(text).width}:undefined
    return layoutBlockLabels(block?.points||[],frame,size.width,size.height,measure)
  },[block,frame,size.width,size.height,fontRevision])
  useEffect(()=>()=>{if(zoomTimer.current)clearTimeout(zoomTimer.current)},[])
  const selectMap=next=>{
    if(next===name)return
    setName(next);setHovered(null);setActiveBlock(null);setZoomPhase('overview');if(zoomTimer.current)clearTimeout(zoomTimer.current);setQuery('');setSelected(null);setBroken(false);setLoaded(false);setRatio(1)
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
  function openBlock(b){
    if(zoomTimer.current)clearTimeout(zoomTimer.current)
    setHovered(null);setActiveBlock(b.key);setZoomPhase('opening');setQuery('');setSelected(null)
    if(smallScreen())viewport.current?.scrollIntoView({block:'nearest',behavior:'smooth'})
    zoomTimer.current=setTimeout(()=>setZoomPhase('detail'),560)
  }
  function closeBlock(){
    if(zoomTimer.current)clearTimeout(zoomTimer.current)
    setZoomPhase('closing');setQuery('');setSelected(null)
    zoomTimer.current=setTimeout(()=>{setActiveBlock(null);setZoomPhase('overview')},560)
  }
  function focusPosition(p){
    setSelected(p.id)
    if(smallScreen())viewport.current?.scrollIntoView({block:'nearest',behavior:'auto'})
  }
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
        </header>
        {block&&zoomPhase!=='overview'&&<div className="atlas-region-bar"><button type="button" className="atlas-back" onClick={closeBlock}><ArrowLeft size={17}/> Все блоки</button><span><ChevronRight size={14}/>{block.label}</span></div>}
        {loading?<div className="atlas-empty" role="status"><MapIcon/><p>Загружаем схему и позиции…</p></div>:
          error?<div className="atlas-empty" role="alert"><p>{error}</p><button className="btn" onClick={()=>retry(r=>r+1)}><RefreshCw/> Повторить</button></div>:
          !map?<div className="atlas-empty"><MapIcon/><p>Схема этой карты пока недоступна в каталоге.</p></div>:
          <div className={'atlas-viewport atlas-frame'+(block?' atlas-frame-detail':'')} ref={viewport} aria-label={'Схема '+name+' с позициями'}>
            {frame&&<div className="atlas-crop" style={{left:frame.left,top:frame.top,width:frame.cropW,height:frame.cropH}}>
              <div className="atlas-crop-image" style={{left:-frame.x0*frame.scale,top:-frame.y0*frame.scale/ratio,width:frame.scale,height:frame.scale/ratio}}>
                {!broken?<img ref={mapImage} key={name+'-'+language} className="atlas-image" src={map.image} alt={'Мини-карта '+name} draggable={false}
                  onLoad={e=>{setRatio(e.currentTarget.naturalWidth/e.currentTarget.naturalHeight);setLoaded(true)}} onError={()=>setBroken(true)}/>:null}
              </div>
            </div>}
            {broken&&<div className="atlas-image-error"><MapIcon/><p>Схема не загрузилась.</p><button className="btn" onClick={()=>{setBroken(false);setLoaded(false)}}>Повторить</button></div>}
            {loaded&&!broken&&frame&&zoomPhase==='overview'&&<AtlasZones image={map.image} imageRef={mapImage} blocks={blocks} frame={frame} toneFor={toneFor} hovered={hovered} onHover={setHovered} onOpen={openBlock}/>}
            {loaded&&!broken&&frame&&zoomPhase==='overview'&&blocks.map(b=>{
              const x=frame.left+b.anchor.x*frame.scale,y=frame.top+b.anchor.y*frame.scale/ratio
              return <button type="button" key={b.key} className={'atlas-zone-name'+(hovered===b.key?' atlas-zone-name-active':'')} style={{left:Math.max(46,Math.min(size.width-46,x)),top:Math.max(22,Math.min(size.height-22,y)),'--marker-tone':toneFor(b.key)}}
                title={b.label+' · '+b.count+' позиций'} onPointerEnter={()=>setHovered(b.key)} onPointerLeave={()=>setHovered(null)} onFocus={()=>setHovered(b.key)} onBlur={()=>setHovered(null)} onClick={()=>openBlock(b)}>{b.label}</button>
            })}
            {loaded&&!broken&&block&&zoomPhase==='detail'&&labels.filter(l=>positions.some(p=>p.id===l.p.id)).map(l=>{
              const {p,x,y,w,h,ax,ay,font}=l
              const dx=x+w/2-ax,dy=y+h/2-ay
              return <React.Fragment key={p.id}>
                <span aria-hidden="true" className={'atlas-callout-line'+(selected===p.id?' atlas-callout-active':'')} style={{left:ax,top:ay,width:Math.hypot(dx,dy),transform:'rotate('+Math.atan2(dy,dx)+'rad)','--marker-tone':toneFor(p.type)}}/>
                <span aria-hidden="true" className="atlas-callout-anchor" style={{left:ax,top:ay,'--marker-tone':toneFor(p.type)}}/>
                <button type="button" className={'atlas-callout-label'+(selected===p.id?' atlas-marker-selected':'')}
                  style={{left:x,top:y,width:w,height:h,fontSize:font,'--marker-tone':toneFor(p.type)}} title={p.text}
                  aria-pressed={selected===p.id} onClick={()=>setSelected(selected===p.id?null:p.id)}><span>{p.text}</span></button>
              </React.Fragment>
            })}
          </div>}
        <div className="atlas-map-foot"><span>{block&&zoomPhase==='detail'?'Все позиции выбранного блока в одном кадре.':'Нажми на заштрихованную цветную зону, чтобы приблизить её.'}</span><span><a href="https://valorant-api.com/" target="_blank" rel="noreferrer">Схема: Valorant-API</a> · <a href="https://bo3.gg/valorant/articles/valorant-callouts-complete-guide" target="_blank" rel="noreferrer">EN</a> · <a href="https://esports.ru/valorant/wiki/vse-pozicii-na-karte-bind-v-valorant/" target="_blank" rel="noreferrer">RU</a></span></div>
      </article>
      <article className="panel atlas-positions">
        <div className="atlas-positions-title">
          {block
            ? <button className="atlas-back" onClick={closeBlock}>← Все блоки</button>
            : <h2><MapPin size={18}/> Блоки карты</h2>}
          <span>{block&&zoomPhase==='detail'?positions.length+' позиций':blocks.length+' блоков'}</span>
        </div>
        {!block || zoomPhase!=='detail' ? <>
          <p className="atlas-block-hint">Выбери крупную область карты, чтобы открыть её позиции.</p>
          <div className="atlas-block-grid">
            {blocks.map(b=><button key={b.key} className="atlas-block-card" style={{'--marker-tone':toneFor(b.key)}} onPointerEnter={()=>setHovered(b.key)} onPointerLeave={()=>setHovered(null)} onFocus={()=>setHovered(b.key)} onBlur={()=>setHovered(null)} onClick={()=>openBlock(b)}>
              <span className="atlas-block-swatch" aria-hidden="true"/><span className="atlas-block-name">{b.label}</span><span className="atlas-block-count">{b.count}</span><ChevronRight size={14} className="atlas-block-open"/>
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

