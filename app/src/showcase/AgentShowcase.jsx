import React, { useEffect, useRef, useState, useMemo } from 'react'
import { ArrowLeft, Grid2X2, ChartNoAxesColumn, History, Star, StickyNote } from 'lucide-react'
import { ACTIVE, KEY, LEVELS, MAX_LEVEL, getScore } from '../data.js'
import { profileOf, poseOf, stageOf, STAGES, LIGHT, CONTROLLER_LIGHT } from './profiles.js'
import { Badge, Frame, Insignia, roles } from './Frame.jsx'
import { drawEnergy } from './energy.js'
import { drawControllerEnergy } from './controllerEnergy.js'
import { mapSplash } from '../mapArt.js'

function Artwork({ profile, stage, prefs, blocked }) {
  const img = useRef(null),
    surface = useRef(null)
  const three = profile.evolution === 'three'
  const [saturation, brightness] = three ? CONTROLLER_LIGHT[stage] : profile.art ? LIGHT[stage] : [0.5 + 0.09 * stage, 0.78 + 0.04 * stage]
  const src = poseOf(profile, stage)
  useEffect(() => {
    const canvas = surface.current,
      art = img.current
    if (!canvas) return
    const c = canvas.getContext('2d')
    if (!c) return
    const { quality, quiet } = prefs
    const designHeight = three ? 670 : 608
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false,
      raf = 0,
      last = 0
    function draw(ms) {
      if (three) drawControllerEnergy(c, profile, stage, ms * 0.001, quality)
      else drawEnergy(c, profile, stage, ms * 0.001, art, quality)
    }
    function tick(ms) {
      if (ms - last >= 1000 / [24, 30, 45, 60][quality] - 1) {
        last = ms
        draw(ms)
      }
      raf = requestAnimationFrame(tick)
    }
    function refresh() {
      cancelAnimationFrame(raf)
      if (!visible || document.hidden || blocked) return
      const w = Math.max(1, Math.min([480, 720, 1050, 1500][quality], Math.ceil(canvas.clientWidth * Math.min(devicePixelRatio, 2))))
      const h = Math.round(w * designHeight / 1190)
      if (w !== canvas.width || h !== canvas.height) {
        canvas.width = w
        canvas.height = h
      }
      c.setTransform(w / 1190, 0, 0, h / designHeight, three ? 0 : (-448 * w) / 1190, three ? 0 : (-20 * h) / 608)
      draw(quiet || media.matches ? 900 : performance.now())
      if (!quiet && !media.matches && stage >= 1) raf = requestAnimationFrame(tick)
    }
    const size = new ResizeObserver(refresh)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      refresh()
    })
    visibility.observe(canvas)
    size.observe(canvas)
    media.addEventListener('change', refresh)
    art.addEventListener('load', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      cancelAnimationFrame(raf)
      visibility.disconnect()
      size.disconnect()
      art.removeEventListener('load', refresh)
      media.removeEventListener('change', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [stage, profile, prefs, blocked, three])
  return (
    <div className="ev-window" aria-hidden>
      <div className="ev-scene">
        {!profile.art && <div className="ev-orbit" />}
        <img
          ref={img}
          key={src}
          src={src}
          alt=""
          decoding="async"
          loading="lazy"
          className={profile.art ? 'ev-art' : 'ev-portrait'}
          style={{ filter: 'saturate(' + saturation + ') brightness(' + brightness + ')' }}
          onError={(event) => {
            if (event.currentTarget.dataset.fallback !== 'true') {
              event.currentTarget.dataset.fallback = 'true'
              event.currentTarget.src = profile.portrait
            }
          }}
        />
        {stage > 0 && <canvas ref={surface} className="ev-energy" />}
      </div>
    </div>
  )
}

export function AgentEvolution({ stage, stats }) {
  return (
    <div className="ev-progress">
      <div className="ev-rank">
        <div>
          <span>STAGE {stage} / 8</span>
          <strong>{STAGES[stage]}</strong>
        </div>
        <div className="ev-gems" aria-hidden>
          {STAGES.slice(1).map((name, i) => (
            <i key={name} className={stage > i ? 'ev-on' : ''} title={name} />
          ))}
        </div>
      </div>
      <div className="ev-stats">
        <div>
          <b>
            {stats.average.toFixed(1)} <small>/ 8.0</small>
          </b>
          <span>Среднее мастерство</span>
        </div>
        <div>
          <b>
            {stats.points} <small>/ {stats.total * MAX_LEVEL}</small>
          </b>
          <span>Очки мастерства</span>
        </div>
        <div>
          <b>{stats.percent}%</b>
          <span>Прогресс</span>
        </div>
      </div>
    </div>
  )
}

function Matrix({ data, maps, agent, edit, stage, profile }) {
  return (
    <div className="ev-matrix">
      {maps.map((map) => {
        const score = getScore(data, agent, map)
        const note = null
        const archived = !ACTIVE.includes(map)
        const label =
          map + ' · ' + score + '/8 · ' + LEVELS[score] + ' · ' + (archived ? 'Вне ротации' : 'Рейтинг')
        return (
          <button
            key={map}
            className="ev-map"
            onClick={() => edit(agent, map)}
            aria-label={label + '. Изменить оценку' + (note ? '. Заметка: ' + note : '')}
            title={label + ' · Изменить оценку' + (note ? '\n' + note : '')}
            data-score={score}
            style={{ '--value': score / 8 }}
          >
            <span className="ev-land">
              <img alt="" loading="lazy" src={mapSplash(map)} />
              {archived && <small>Архив</small>}
              {note && <StickyNote size={15} />}
            </span>
            <span className="ev-seal">{stage >= 3 && score > 0 && <Insignia style={profile.style} />}</span>
            <b>{map}</b>
            <span className="ev-score">
              {score} <small>/ 8</small>
            </span>
            {note && <span className="ev-note">{note}</span>}
          </button>
        )
      })}
    </div>
  )
}
const tabs = [
  [Grid2X2, 'Матрица мастерства', 'Матрица'],
  [ChartNoAxesColumn, 'Статистика', 'Статистика'],
  [History, 'История изменений', 'История'],
]

export function AgentShowcase(props) {
  const { stats, agent, maps, prefs, main, bench, blocked, transition, breakdown, history } = props
  const [tab, setTab] = useState(0)
  const stage = stageOf(stats.average)
  const profile = useMemo(() => profileOf(agent), [agent])
  const Role = roles[profile.role.id]
  return (
    <div
      className="ev"
      data-stage={stage}
      data-style={profile.style}
      data-evolution={profile.evolution || 'classic'}
      data-art-format={profile.artFormat || 'landscape'}
      data-change={transition}
      data-tier={
        stage === 8
          ? 'absolute'
          : stage >= (profile.evolution === 'three' ? 7 : 5)
            ? 'transcendence'
            : stage >= (profile.evolution === 'three' ? 4 : 3)
              ? 'ascension'
              : stage
                ? 'awakening'
                : 'initial'
      }
      style={{ '--primary': profile.primary, '--secondary': profile.secondary, '--power': stage / 8 }}
    >
      <section className="ev-hero">
        <Artwork {...{ profile, stage, prefs, blocked }} />
        <a className="ev-back" href="#agents">
          <ArrowLeft />
          Агенты / {agent}
          {main && <Star aria-label="Мейн" fill="currentColor" />}{bench && <Star className="bench-star" aria-label="Bench"><title>Bench</title></Star>}
        </a>
        <Badge stage={stage} style={profile.style} />
        <div className="ev-info">
          <h2>{agent}</h2>
          <div className="ev-role" title={profile.role.singular}>
            <Role />
            {profile.role.id}
            <i />
            <Insignia style={profile.style} />
            {profile.title}
          </div>
          <p>{profile.bio}</p>
        </div>
        <AgentEvolution stage={stage} stats={stats} />
        <Frame stage={stage} style={profile.style} />
        {transition && <div className="ev-wash" aria-hidden />}
      </section>
      <div className="ev-tabs" role="group" aria-label="Разделы профиля">
        {tabs.map(([Icon, label, short], i) => (
          <button
            key={label}
            aria-pressed={tab === i}
            aria-controls="ev-content"
            aria-label={label}
            onClick={() => setTab(i)}
          >
            <Icon />
            <span>{label}</span>
            <small>{short}</small>
          </button>
        ))}
      </div>
      <div className="ev-content" id="ev-content">
        {tab === 0 && <Matrix {...props} stage={stage} profile={profile} />}
        {tab === 1 && breakdown}
        {tab === 2 && history}
        <Frame bottom stage={stage} style={profile.style} />
      </div>
    </div>
  )
}

export function EvolutionNotice({ agent, change, stage }) {
  const profile = profileOf(agent)
  return (
    <div
      className="ev-change"
      role="status"
      style={{ '--lit': profile.primary, '--ice': '#edf5ff', '--mist': profile.primary + '52' }}
    >
      <Insignia style={profile.style} />
      <div>
        {change === 'up' ? 'Новая стадия' : 'Стадия снижена'} · {agent} · {stage}/8
        <b>{STAGES[stage]}</b>
      </div>
    </div>
  )
}

