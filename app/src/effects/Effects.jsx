import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  X,
  Play,
  Check,
  Monitor,
  Expand,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Diamond,
  Medal,
} from 'lucide-react'
import { ACTIVE, COLORS, DESCRIPTIONS, LEVELS } from '../data.js'
import { plaques } from './plaque.js'
import { SIGNATURES } from '../showcase/profiles.js'
import { Insignia } from '../showcase/Frame.jsx'
import { engine, PROFILES } from './renderer.js'
export const color = (i) => ({ '--hue': COLORS[i] })
const fancy = [
  'Покой',
  'Холодный свет',
  'Изумрудная спираль',
  'Грозовой фронт',
  'Гравитационная линза',
  'Хрустальная грань',
  'Жидкое золото',
  'Разлом',
  'Вознесение',
]
export function Film({ tier, kind = 'tile', scope = 'page', gain = 0.78, radius = 6, mirror = false }) {
  const slot = useRef(null)
  useLayoutEffect(() => {
    if (tier < 2) return
    return engine.mount(slot.current, tier, kind, scope, gain, radius, mirror)
  }, [tier, kind, scope, gain, radius, mirror])
  return (
    <span
      aria-hidden="true"
      ref={slot}
      className={'film film-' + tier}
      style={{
        '--alpha': gain,
        ...(kind === 'plate' && { mask: plaques[tier]['--cut'] + ' center/100% 100% no-repeat' }),
        '--surface': tier > 1 ? 'url(./vfx/' + tier + '.webp)' : 'none',
        borderRadius: radius,
      }}
    />
  )
}
export function MonitorReadout({ inline = false }) {
  const [values, set] = useState(engine.stats)
  useEffect(() => {
    const id = setInterval(() => set(engine.stats), 550)
    return () => clearInterval(id)
  }, [])
  return (
    <div className={inline ? 'meter' : 'meter float'}>
      <Monitor size={15} />
      <span>{values.mode}</span>
      <b>{values.fps} FPS</b>
      <span>{values.count} в кадре</span>
      <span>{values.passes} слоёв</span>
    </div>
  )
}

// Only cover the first column's halo when cells actually slide under the sticky names.
export function syncMatrixScroll({ currentTarget }) {
  currentTarget.toggleAttribute('data-shifted', currentTarget.scrollLeft > 0)
  currentTarget.toggleAttribute('data-shifted-y', currentTarget.scrollTop > 0)
}

export function RatingFace({ level, flip = false, agent }) {
  const previous = useRef(level)
  const rim = useRef(null)
  useLayoutEffect(() => {
    const up = previous.current < level
    previous.current = level
    const node = rim.current
    if (!up || !node.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const main = node.closest('main')
    if (!main) return
    let reveal
    // A promotion first opens the existing full-screen reward. Wait for it to close.
    const observer = new MutationObserver(play)
    function play() {
      if (main.dataset.still !== 'false') return
      observer.disconnect()
      if (!node.getClientRects().length || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      reveal = node.animate([
        { opacity: .3, transform: 'scale(.84)' },
        { opacity: 1, transform: 'scale(1.055)', filter: 'brightness(1.8)', offset: .4 },
        { transform: 'scale(1)', filter: 'brightness(1)' }
      ], { duration: 540, easing: 'ease-out' })
    }
    observer.observe(main, { attributes: true, attributeFilter: ['data-still'] })
    play()
    return () => { observer.disconnect(); reveal?.cancel() }
  }, [level])
  const signature = level === 8 && SIGNATURES[agent]
  return (
    <>
      <Film tier={level} kind="plate" gain={level === 8 ? .84 : .78} mirror={flip} radius={0} />
      {level >= 2 && <span className="plate-shade" aria-hidden="true" style={{ '--cut': plaques[level]['--cut'] }} />}
      {level >= 2 && <span className="plate-halo" aria-hidden="true" style={{ '--halo': plaques[level]['--halo'] }} />}
      <span ref={rim} className="regalia" aria-hidden="true" style={plaques[level]}>
        {level >= 2 && <i className="charge" />}
        {level >= 4 && <><i className="embers" /><i className="gem" /></>}
        {level === 8 && <i className="crest" style={{ '--core': signature?.primary || '#82eeff' }}>
          <Insignia style={signature?.style || 'standard'} />
        </i>}
      </span>
      <strong>{level}</strong>
    </>
  )
}
export function Choice({ level, selected, onChange, scope = 'page', label = '' }) {
  return (
    <button
      type="button"
      className={'tier-option tier-' + level}
      style={color(level)}
      data-hit
      aria-pressed={selected}
      aria-label={label + level + ' · ' + LEVELS[level]}
      onClick={() => onChange(level)}
    >
      <Film tier={level} scope={scope} gain={0.83} radius={9} />
      <span className="shade" />
      <strong>{level}</strong>
      <span className="choice-name">{LEVELS[level]}</span>
      {selected && (
        <span className="selected-check">
          <Check size={14} strokeWidth={3} />
        </span>
      )}
    </button>
  )
}
export function Gallery({ onPlay, level, setLevel, settings, prefs }) {
  const [full, setFull] = useState(false)
  const [preview,setPreview] = useState('effect')
  useLayoutEffect(() => {
    engine.wake()
  }, [full])
  const move = (delta) => setLevel((level + delta + 9) % 9)
  useEffect(() => {
    if (!full) return
    function key(e) {
      if (document.querySelector('[data-output="reward"],[data-output="dialog"]')) return
      if (e.key === 'Escape') setFull(false)
      if (e.key === 'ArrowRight') move(1)
      if (e.key === 'ArrowLeft') move(-1)
    }
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', key)
    return () => {
      document.body.style.overflow = before
      document.removeEventListener('keydown', key)
    }
  }, [full, level])
  const stage = (
    <div className={'theatre t-' + level} style={color(level)} data-hit>
      <Film tier={level} key={level} kind="stage" gain={1} radius={full ? 0 : 14} />
      <div className="veil" />
      <div className="scene-title">
        <b>{level}</b>
        <div>
          <h2>{LEVELS[level]}</h2>
          <p>{fancy[level]}</p>
        </div>
      </div>
      <div className="scene-actions">
        {level > 0 && (
          <button className="btn frost" onClick={() => onPlay({ tier: level, demo: true })}>
            <Play size={16} fill="currentColor" /> Показать повышение
          </button>
        )}
        <button
          className="btn frost icon-btn"
          aria-label={full ? 'Свернуть' : 'На весь экран'}
          title={full ? 'Свернуть' : 'На весь экран'}
          onClick={() => setFull(!full)}
        >
          {full ? <X /> : <Expand />}
        </button>
      </div>
      <button className="step-btn prev" aria-label="Предыдущий уровень" onClick={() => move(-1)}>
        <ChevronLeft />
      </button>
      <button className="step-btn next" aria-label="Следующий уровень" onClick={() => move(1)}>
        <ChevronRight />
      </button>
    </div>
  )
  return (
    <section data-output={full ? 'page' : undefined} className={'gallery' + (full ? ' fullscreen' : '')}>
      <div className="gallery-head">
        <p>Здесь можно примерить любой уровень. Оценки в матрице останутся прежними.</p>
        <button className="btn quiet" onClick={settings}>
          <Monitor size={17} />
          {PROFILES[prefs.quality].name} качество
        </button>
      </div>
      <div className="tabs preview-tabs">
        <button aria-pressed={preview==='effect'} onClick={()=>setPreview('effect')}>Эффект</button>
        <button aria-pressed={preview==='matrix'} onClick={()=>{setFull(false);setPreview('matrix')}}>Матрица</button>
      </div>
      {(preview==='effect'||full) ? stage : <div className="stack matrix-preview">
        <div className="row"><p>Тестовая матрица · выбранный уровень в первом столбце</p><b style={{color:COLORS[level]}}>{level}/8 · {LEVELS[level]}</b></div>
        <section className="table-box" data-clip onScroll={syncMatrixScroll}><table><thead><tr><th data-lock>Агент</th>{ACTIVE.map(m=><th key={m}>{m}</th>)}<th>Прогресс</th></tr></thead>
        <tbody>{['Omen','KAY/O','Cypher','Neon'].map((name,row)=>{
          const levels=ACTIVE.map((_,i)=>i===0?level:(i+row*2)%9)
          const pct=Math.round(levels.reduce((a,b)=>a+b,0)/56*100)
          return <tr key={name}><th><span className="agent-link"><span className="pic"><img alt="" src={'./agents/'+name.toLowerCase().replace('/','')+'.png'}/></span><b>{name}</b></span></th>
          {levels.map((n,i)=><td key={i}><button className={'rating lv-'+n} style={color(n)} data-hit title={LEVELS[n]} aria-label={name+' '+ACTIVE[i]+' '+n} onClick={()=>setLevel(n)}><RatingFace level={n} agent={name} flip={i%2===1}/></button></td>)}
          <td className="pct"><b>{pct}%</b><div className="bar"><i style={{width:pct+'%'}}/></div></td></tr>
        })}</tbody></table></section>
      </div>}
      <div className="tier-strip samples" aria-label="Рамки матрицы">
        {LEVELS.map((v, i) => (
          <button
            key={i}
            data-hit
            aria-label={i + ' · ' + v}
            aria-pressed={i === level}
            style={color(i)}
            onClick={() => setLevel(i)}
          >
            <span className={'rating lv-' + i}>
              <RatingFace level={i} />
            </span>
            <span className="sample-name">{v}</span>
          </button>
        ))}
      </div>
      <div className="info-copy">
        <Diamond size={17} style={{ color: COLORS[level] }} />
        {DESCRIPTIONS[level]}
      </div>
    </section>
  )
}

function Fireworks({ tier, duration, quality }) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext('2d')
    const n = PROFILES[quality].sparks,
      colors = [
        COLORS[tier],
        '#ffffff',
        tier === 8 ? '#97e4ff' : COLORS[tier],
        tier === 8 ? '#ffbeeb' : COLORS[tier],
      ]
    let id,
      begin = performance.now(),
      w,
      h,
      unit
    function resize() {
      const d = Math.min(devicePixelRatio, PROFILES[quality].ratio)
      w = canvas.width = canvas.clientWidth * d
      h = canvas.height = canvas.clientHeight * d
      unit = Math.min(w, h)
    }
    resize()
    const sparks = Array.from({ length: Math.round(n * (0.48 + tier * 0.12)) }, (_, i) => ({
      angle: i * 2.399963,
      mass: Math.random() * 0.8 + 0.28,
      lag: Math.random() * 0.18,
      hue: colors[i % 4],
      s: Math.random() + 0.12,
    }))
    function frame(now) {
      if (!canvas.isConnected) return
      const time = (now - begin) / duration
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.translate(w * 0.5, h * (tier === 8 ? 0.438 : 0.47))
      ctx.globalCompositeOperation = 'lighter'
      for (const particle of sparks) {
        const { mass: m, angle: a, lag, s, hue } = particle
        const elapsed = Math.max(0, time - lag)
        let f = elapsed * 1.35
        let theta = a
        let radius = 0.6 * m * (1 - Math.exp(-4 * f))
        let dy = 0
        if (tier === 1) {
          dy = -unit * f * 0.5
          radius = m * 0.22
        }
        if (tier === 2) {
          theta += f * 4
          radius *= 0.8
          dy = unit * Math.sin(theta * 3) * 0.035
        }
        if (tier === 3) {
          theta = (Math.round((a / Math.PI) * 5) * Math.PI) / 5
          radius *= 1.24
          dy = unit * 0.005 * Math.sin(f * 45 + m * 13)
        }
        if (tier === 4) {
          theta += 4.5 * Math.exp(-3 * f)
          radius = 0.55 * m * (1 - f) + f * f * 0.38
        }
        if (tier === 5) {
          theta += f * 0.7 * s
          dy = unit * 0.21 * f * f
        }
        if (tier === 6) {
          radius *= 1.2
          dy = unit * (0.75 * f * f - 0.526 * f)
        }
        if (tier === 7) {
          theta += 0.13 * Math.cos(f * 6 + m * 16)
          radius *= 1.4
          dy = -0.15 * f * unit
        }
        if (tier === 8) {
          const explode = Math.max(0, (elapsed - 0.24) * 2)
          theta += Math.min(0.24, elapsed) * 6 + explode * 0.45
          radius = elapsed < 0.24 ? (0.24 - elapsed) * 2.65 * m : 0.82 * m * (1 - Math.exp(-5 * explode))
        }
        let x = Math.cos(theta) * radius * unit * 1.47,
          y = Math.sin(theta) * radius * unit + dy
        ctx.globalAlpha = Math.min(1, f * 11) * Math.max(0, 1 - time * time) * s * 0.92
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(theta)
        ctx.fillStyle = hue
        const length = unit * s * (tier === 8 ? 0.028 : tier === 7 ? 0.018 : 0.009)
        if (tier === 5 || tier === 8) {
          ctx.beginPath()
          ctx.moveTo(-length, 0)
          ctx.lineTo(0, -length * 0.2)
          ctx.lineTo(length * 0.57, 0)
          ctx.lineTo(0, length * 0.2)
          ctx.closePath()
          ctx.fill()
        } else ctx.fillRect(0, 0, length, 0.00185 * unit)
        ctx.restore()
      }
      ctx.restore()
      if (time < 1) id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('resize', resize)
    }
  }, [tier, duration, quality])
  return <canvas className="particles" ref={ref} aria-hidden="true" />
}
export function Reward({ item, onDone, quality, quiet }) {
  const { tier, demo, agent, map } = item
  const apex = tier === 8,
    still = quiet || matchMedia('(prefers-reduced-motion: reduce)').matches
  const duration = still ? 1450 : apex ? 4650 : demo ? 2350 : 1650
  useEffect(() => {
    const timer = setTimeout(onDone, duration)
    return () => clearTimeout(timer)
  }, [item, duration])
  return (
    <div
      data-output="reward"
      className={'reward ' + (apex ? 'apex ' : '') + 'reveal-' + tier + (still ? ' still' : '')}
      style={{ ...color(tier), '--duration': duration + 'ms' }}
      role="dialog"
      aria-modal="true"
      aria-label="Повышение уровня"
      onClick={onDone}
    >
      <div className="theatre reward-film">
        <Film tier={tier} kind="stage" scope="reward" gain={1} radius={0} />
        <div className="veil" />
      </div>
      {!still && <Fireworks tier={tier} duration={duration} quality={quality} />}
      <div className="iris" />
      <div className="burst" />
      <div className="laurel">
        <span />
        <span />
        <span />
      </div>
      <div className="unlocked">
        <div className="kicker">
          <Medal size={19} />
          {demo ? 'Предпросмотр' : agent + '  /  ' + map}
        </div>
        <div className="award-number">{tier}</div>
        <h2>{LEVELS[tier]}</h2>
        <p>{!demo ? 'Новый уровень владения' : fancy[tier]}</p>
      </div>
      <button className="close-reward btn frost" autoFocus>
        <X size={15} /> Закрыть
      </button>
    </div>
  )
}
