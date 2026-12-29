import {AccountName} from './AccountRole.jsx'
import {ProfileAvatar} from './ProfileAvatar.jsx'
import { AgentShowcase } from './showcase/AgentShowcase.jsx'
import { mapSplash } from './mapArt.js'
import React, { useState, useEffect } from 'react'
import {
  Star,
  CircleDot,
  Crosshair,
  Zap,
  Shield,
  Search,
  X,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  StickyNote,
  RotateCcw,
  Download,
  Upload,
  Check,
  HardDrive,
  Map,
  SlidersHorizontal,
  Grid2X2,
  Users,
  ChartNoAxesColumn,
  History,
  Layers,
  Trophy,
  Pencil, BookOpen, NotebookPen, UserCircle,
} from 'lucide-react'
import {
  ACTIVE,
  MAPS,
  ROLES,
  AGENTS,
  KEY,
  LEVELS,
  DESCRIPTIONS,
  COLORS,
  statistics,
  getScore, benchOf, poolOf,
} from './data.js'
import { ACHIEVEMENTS, achievementCount, mainsOf } from './achievements.js'
import { Film, RatingFace, syncMatrixScroll, Choice, MonitorReadout, color } from './effects/Effects.jsx'
import { engine } from './effects/renderer.js'

export const NAV = [
  ['matrix', 'Матрица', Grid2X2],
  ['gallery', 'Галерея эффектов', Sparkles],
  ['agents', 'Агенты', Users],
  ['maps', 'Карты', Map],
  ['stats', 'Статистика', ChartNoAxesColumn],
  ['achievements', 'Достижения', Trophy],
  ['workshop', 'Мастерская', BookOpen],
  ['notes', 'Мои заметки', NotebookPen],
  ['profile', 'Профиль и облако', UserCircle],
  ['history', 'История', History],
  ['backup', 'Мои данные', HardDrive],
]
const roleIcons = [CircleDot, Zap, Shield, Crosshair]
export const names = AGENTS.map((a) => a.name)
const roleOf = (name) => ROLES.find((r) => r.agents.includes(name))
const href = (name) => '#agent/' + encodeURIComponent(name)
const score = (data, name, maps) => statistics(data, [name], maps).percent
const portrait = (name) => './agents/' + name.toLowerCase().replace('/', '') + '.png'
export function Pic({ name }) {
  return (
    <span className="pic" style={{ '--tone': roleOf(name).color }}>
      <img src={portrait(name)} alt="" />
    </span>
  )
}
function PoolStar({data,name,size=13}) {
  const main=mainsOf(data).includes(name), reserve=benchOf(data).includes(name)
  if(!main&&!reserve)return null
  return <Star size={size} className={main?'star':'star bench-star'} fill={main?'currentColor':'none'} aria-label={main?'Мейн':'Bench'}><title>{main?'Мейн':'Bench'}</title></Star>
}
function Bar({ n, tint }) {
  return (
    <div className="bar">
      <i style={{ width: n + '%', background: tint }} />
    </div>
  )
}
export function Sidebar({ page, agent, data, maps, settings, problem, open, close, editMains, user }) {
  const reserve=benchOf(data)
  return (
    <>
      {open && <button className="backdrop" aria-label="Закрыть меню" onClick={close} />}
      <aside className={'app-sidebar' + (open ? ' open' : '')} aria-label="Навигация Ascension">
        <a className="brand" href="#matrix" onClick={close}>
          <img src="./mark.svg" alt="" />
          <div>
            ASCENSION<small>VALORANT MASTERY</small>
          </div>
        </a>
        <a className="sidebar-account" href="#profile" onClick={close} aria-current={page==="profile"?"page":undefined}>{user&&<ProfileAvatar value={data.community?.profile?.avatar} className="sidebar-avatar" name={data.community?.profile?.nickname}/>}<span><b>{user?<AccountName name={data.community?.profile?.nickname||user.nickname} role={user.role}/>:"Гость"}</b><small>{user?"Мой аккаунт":"Локальный режим"}</small></span><ChevronRight size={16}/></a>
        <nav aria-label="Разделы">
          {NAV.filter(([id])=>id!=='profile').map(([id, text, Icon]) => (
            <a
              key={id}
              href={'#' + id}
              onClick={close}
              aria-current={(page === 'agent' ? 'agents' : page) === id ? 'page' : undefined}
            >
              <span className="nav-icon"><Icon /></span>
              <span className="nav-label">{text}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-pool">
          <h4 className="pool-heading">Мой пул <button className="pool-edit" title="Изменить состав" aria-label="Изменить состав" onClick={editMains}><Pencil size={14}/></button></h4>
          {poolOf(data).map((name,i) => {
            const progress = score(data, name, maps)
            const bench=reserve.includes(name)
            return <React.Fragment key={name}>{bench&&i===mainsOf(data).length&&<h4 className="pool-bench-heading">Bench</h4>}<a href={href(name)} onClick={close} className={(agent === name ? 'current' : '')+(bench?' pool-reserve':'')} style={{'--main-tone':roleOf(name).color}}>
              <Pic name={name} />
              <span className="pool-info"><b>{name}</b><span className="pool-track" aria-hidden="true"><i style={{width:progress+'%'}} /></span></span>
              <span className="pool-percent">{progress}%</span>
            </a></React.Fragment>
          })}
        </div>
        <div className="sidebar-foot">
          <button onClick={settings}>
            <SlidersHorizontal />
            Графика
          </button>
          <a className={problem ? 'local bad' : 'local'} href="#backup" onClick={close}>
            <i />
            {problem ? 'Ошибка записи' : 'Локально'}
            <span>v0.5</span>
          </a>
        </div>
      </aside>
    </>
  )
}
export function Scope({ maps, setMaps }) {
  return (
    <div className="scope">
      {[ACTIVE, MAPS].map((set, i) => (
        <button key={i} aria-pressed={maps === set} onClick={() => setMaps(set)}>
          {i ? 'Все карты' : 'Рейтинг'} <span>{set.length}</span>
        </button>
      ))}
    </div>
  )
}
export function SearchBox({ value, setValue, placeholder = 'Поиск агента' }) {
  return (
    <label className="search">
      <Search size={17} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {value && (
        <button title="Очистить" onClick={() => setValue('')}>
          <X size={15} />
        </button>
      )}
    </label>
  )
}
export function Overview({ data, maps }) {
  const stats = statistics(data, names, maps)
  return (
    <section className="summary">
      <div className="splash" data-hit>
        <Film tier={8} kind="stage" gain={1} radius={14} />
      </div>
      <div className="fade" />
      <div className="metrics">
        <div className="total">
          <p>Общее мастерство</p>
          <div>
            <b>
              {stats.percent}
              <em>%</em>
            </b>
            <small>
              {stats.points} / {stats.total * 8} очков
            </small>
          </div>
          <Bar n={stats.percent} />
        </div>
        <div>
          <p>
            <Layers />
            Изучено
          </p>
          <b>
            {stats.started}
            <small> / {stats.total}</small>
          </b>
        </div>
        <div className="achievement-metric">
          <a href="#achievements" aria-label="Открыть достижения">
            <p><Trophy /> Достижения</p>
            <b>{achievementCount(data)}<small> / {ACHIEVEMENTS.length}</small></b>
          </a>
        </div>
        <div>
          <p>
            <Star />
            Мой пул
          </p>
          <b>
            {statistics(data, poolOf(data), maps).percent}
            <em>%</em>
          </b>
        </div>
      </div>
      <a className="explore" href="#gallery">
        <Sparkles size={15} />
        Галерея эффектов
        <ArrowUpRight size={15} />
      </a>
    </section>
  )
}

function Rating({ name, map, data, edit, flip = false }) {
  const level = getScore(data, name, map)
  const note = null
  const label = name + ' · ' + map + ' · ' + level + ' · ' + LEVELS[level]
  return (
    <button
      data-hit
      className={'rating lv-' + level}
      style={color(level)}
      onClick={() => edit(name, map)}
      aria-label={label + (note ? ' · Есть заметка' : '')}
      title={label + (note ? '\n' + note : '')}
    >
      <RatingFace level={level} agent={name} flip={flip} />
      {note && <StickyNote size={13} className="note-marker" />}
    </button>
  )
}
// A single-map view keeps all touch targets comfortably sized, with no horizontal scrolling.
function MobileMatrix({agents,data,maps,edit}) {
  const [picked,setPicked]=useState(maps[0])
  const map=maps.includes(picked)?picked:maps[0]
  return <section className="mobile-matrix panel" aria-label="Матрица по карте">
    <div className="mobile-map-picker">
      <div className="map-picker-heading"><b>Карта</b><span>{maps.indexOf(map)+1} / {maps.length}</span></div>
      <div className="map-rail" role="group" aria-label="Выбрать карту">
        {maps.map(m=><button key={m} type="button" aria-pressed={map===m} onClick={e=>{setPicked(m);e.currentTarget.scrollIntoView({block:'nearest',inline:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}}>
          <img loading="lazy" src={mapSplash(m)} alt=""/><span>{m}{!ACTIVE.includes(m)&&<small>Архив</small>}</span>
        </button>)}
      </div>
    </div>
    <div className="mobile-matrix-label"><span>Агент / прогресс</span><span>Оценка</span></div>
    {agents.map(name=>{
      const level=getScore(data,name,map)
      const pct=score(data,name,maps)
      return <div key={name} className="mobile-agent-row">
        <a href={href(name)} className="mobile-agent-link">
          <Pic name={name}/>
          <div><b>{name} <PoolStar {...{data,name}} size={12}/></b>
            <small>{roleOf(name).singular} · {pct}%</small><Bar n={pct}/></div>
        </a>
        <div className="mobile-score"><Rating key={map} {...{name,map,data,edit}}/><span>{LEVELS[level]}</span></div>
      </div>
    })}
  </section>
}

export function Roster({ data, maps, edit, grid, role, setRole, query, setQuery, showTier }) {
  const matched = (name) =>
    name.replace('/', '').toLowerCase().includes(query.trim().toLowerCase().replace('/', ''))
  const agents = (
    role === 'mains'
      ? mainsOf(data)
      : role === 'bench' ? benchOf(data)
      : role !== 'all'
        ? ROLES.find((r) => r.id === role).agents
        : [...poolOf(data), ...names.filter((n) => !poolOf(data).includes(n))]
  ).filter(matched)
  return (
    <>
      <div className="filters">
        <div className="tabs">
          {[
            ['all', 'Все'],
            ['mains', 'Мейны', Star],
            ['bench', 'Bench', Layers],
            ...ROLES.map((r, i) => [r.id, r.name, roleIcons[i]]),
          ].map(([id, label, Icon]) => (
            <button key={id} aria-pressed={role === id} onClick={() => setRole(id)}>
              {Icon && <Icon />}
              {label}
            </button>
          ))}
        </div>
        <SearchBox value={query} setValue={setQuery} />
      </div>
      {!agents.length ? (
        <div className="empty panel">Агенты не найдены</div>
      ) : grid ? (
        <>
          <MobileMatrix {...{agents,data,maps,edit}}/>
          <section className="table-box desktop-matrix" data-clip onScroll={syncMatrixScroll}>
            <table className={maps === MAPS ? 'expanded' : ''}>
              <thead>
                <tr>
                  <th data-lock>
                    Агент <small>{agents.length}</small>
                  </th>
                  {maps.map((m) => (
                    <th key={m}>
                      {m}
                      {!ACTIVE.includes(m) && <small>вне пула</small>}
                    </th>
                  ))}
                  <th>Прогресс</th>
                </tr>
              </thead>
              <tbody>
                {agents.map((name) => {
                  const pct = score(data, name, maps)
                  return (
                    <tr key={name}>
                      <th>
                        <a className="agent-link" href={href(name)}>
                          <Pic name={name} />
                          <div>
                            <b>{name}</b>
                            <small>{roleOf(name).singular}</small>
                          </div>
                          <PoolStar {...{data,name}}/>
                        </a>
                      </th>
                      {maps.map((map, i) => (
                        <td key={map}>
                          <Rating {...{ name, map, data, edit }} flip={i % 2 === 1} />
                        </td>
                      ))}
                      <td className="pct">
                        <b>{pct}%</b>
                        <Bar n={pct} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
          <div className="legend">
            {LEVELS.map((text, i) => (
              <button style={color(i)} key={i} onClick={() => showTier(i)}>
                <b>{i}</b>
                {text}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="agents-grid">
          {agents.map((name) => {
            const pct = score(data, name, maps)
            const r = roleOf(name)
            return (
              <a key={name} href={href(name)} className="agent-card panel" style={{ '--tone': r.color }}>
                <Pic name={name} />
                <div>
                  <small>{r.singular}</small>
                  <h2>
                    {name} <PoolStar {...{data,name}} size={15}/>
                  </h2>
                  <Bar n={pct} />
                  <b>{pct}%</b>
                  <div className="mini-maps">
                    {maps.map((m) => (
                      <i
                        key={m}
                        title={m + ' · ' + getScore(data, name, m) + '/8'}
                        style={color(getScore(data, name, m))}
                      />
                    ))}
                  </div>
                  <small>
                    {statistics(data, [name], maps).average.toFixed(1)}/8 · {statistics(data, [name], maps).points}/{maps.length * 8} очков
                  </small>
                </div>
                <ChevronRight size={16} />
              </a>
            )
          })}
        </div>
      )}
    </>
  )
}
export function Agent(props) {
  const {data,agent,maps} = props
  const st = statistics(data, [agent], maps)
  return <AgentShowcase {...props} stats={st} main={mainsOf(data).includes(agent)} bench={benchOf(data).includes(agent)}
    breakdown={<Breakdown title="Распределение мастерства"
      entries={st.counts.map((n,i)=>[i + ' · ' + LEVELS[i], st.total ? 100*n/st.total : 0, COLORS[i], n])} />}
    history={<Activity data={data.history.filter(h => h.agent === agent)} search />}
  />
}
export function Activity({ data, search = false }) {
  const [query, setQuery] = useState('')
  const [size, more] = useState(60)
  const filtered = data.filter((h) =>
    (h.agent + ' ' + h.map)
      .replace('/', '')
      .toLowerCase()
      .includes(query.trim().toLowerCase().replace('/', '')),
  )
  return (
    <>
      {search && (
        <div className="row">
          <p>Записей в истории · {filtered.length}</p>
          <SearchBox value={query} setValue={setQuery} placeholder="Агент или карта" />
        </div>
      )}
      <section className="activity panel">
        {filtered.slice(0, size).map(({ agent, map, from, to, at }, i) => (
          <div key={i} className="event">
            <a href={href(agent)}>
              <Pic name={agent} />
              <b>{agent}</b>
            </a>
            <span>{map}</span>
            <div>
              <em style={color(from)}>{from}</em>
              <ArrowRight size={15} />
              <em style={color(to)}>{to}</em>
              <span>{LEVELS[to]}</span>
            </div>
            <time>{new Date(at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}</time>
          </div>
        ))}
        {!filtered.length && <p className="empty">{query ? 'Ничего не найдено' : 'Изменений пока нет'}</p>}
        {filtered.length > size && (
          <button className="btn quiet" onClick={() => more(size + 60)}>
            Показать ещё
          </button>
        )}
      </section>
    </>
  )
}
function Breakdown({ title, entries }) {
  return (
    <section className="panel breakdown">
      <h2>{title}</h2>
      {entries.map(([key, value, tint, stat]) => (
        <div key={key}>
          <span>{names.includes(key) ? <a href={href(key)}>{key} ↗</a> : key}</span>
          <Bar n={value} tint={tint} />
          <b>{stat ?? value + '%'}</b>
        </div>
      ))}
    </section>
  )
}
export function Stats({ data, maps }) {
  const stats = statistics(data, names, maps)
  const sorted = names
    .map((name) => ({ name, ...statistics(data, [name], maps) }))
    .sort((a, b) => b.points - a.points)
    .map((a) => [a.name, a.percent, roleOf(a.name).color])
  return (
    <>
      <Overview {...{ data, maps }} />
      <div className="charts">
        <Breakdown
          title="Роли"
          entries={ROLES.map((r) => [r.name, statistics(data, r.agents, maps).percent, r.color])}
        />
        <Breakdown
          title="Распределение уровней"
          entries={stats.counts.map((n, i) => [i + ' · ' + LEVELS[i], (100 * n) / stats.total, COLORS[i], n])}
        />
        <Breakdown
          title="Мастерство карт"
          entries={maps.map((m) => [m, statistics(data, names, [m]).percent])}
        />
        <Breakdown title="Лучшие агенты" entries={sorted.slice(0, 10)} />
      </div>
    </>
  )
}
export function Backup({ data, download, load, reset, problem, settings }) {
  return (
    <section className="backups stack">
      <article className="panel">
        <h2>
          <HardDrive /> Резервная копия
        </h2>
        <p>
          Оценок выше нуля · {Object.keys(data.scores).length}　 Заметок · {(data.community?.notes?.length || Object.keys(data.notes).length)}　
          Записей истории · {data.history.length}
        </p>
        <p>
          Изменения хранятся в этом профиле браузера по адресу {location.origin}. Экспортируй копию перед
          очисткой данных сайта или сменой браузера.
        </p>
        <div className="actions">
          <button className="btn primary" onClick={download}>
            <Download /> Экспорт JSON
          </button>
          <label className="btn import">
            <Upload />
            Импорт JSON
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files[0]
                e.target.value = ''
                if (file) load(file)
              }}
            />
          </label>
        </div>
      </article>
      <article className="panel">
        <h2>
          <SlidersHorizontal /> Автосохранение
        </h2>
        <p>
          {problem ||
            'Оценки записываются в матрице, заметки и раскидки - в отдельных разделах. Графика настраивается отдельно на этом устройстве.'}
        </p>
        <button className="btn" onClick={settings}>
          Настройки графики
        </button>
      </article>
      <article className="panel">
        <h2>
          <Map /> Ротация карт
        </h2>
        <p>{ACTIVE.join(' · ')}</p>
        <p>Состав пула из v2.0. Остальные карты доступны во вкладке «Все карты».</p>
        <div className="actions">
          {[
            ['Список агентов', 'en-us/agents/'],
            ['Ротация 13.08', 'en-us/news/game-updates/valorant-patch-notes-13-08/'],
            ['Патч 13.11', 'en-gb/news/game-updates/valorant-patch-notes-13-11/'],
          ].map(([label, url]) => (
            <a target="_blank" rel="noreferrer" key={url} href={'https://playvalorant.com/' + url}>
              {label} <ArrowUpRight size={14} />
            </a>
          ))}
        </div>
      </article>
      <article className="panel">
        <h2>
          <RotateCcw /> Сброс прогресса
        </h2>
        <p>Удаляет все оценки, заметки, историю и достижения; возвращает начальный состав мейнов. Сначала сохрани копию JSON.</p>
        <button className="btn danger" onClick={reset}>
          Сбросить всё
        </button>
      </article>
    </section>
  )
}

export function Editor({ data, agent, map, save, cancel }) {
  const [level, setLevel] = useState(getScore(data, agent, map))
  return (
    <>
      <div className="edit-title">
        <Pic name={agent} />
        <div>
          <h2 id="modal-title">
            {agent} <span>/</span> {map}
          </h2>
          <small>Уровень мастерства</small>
        </div>
      </div>
      <div className="tier-strip">
        {LEVELS.map((v, i) => (
          <Choice key={i} level={i} selected={level === i} scope="dialog" onChange={setLevel} />
        ))}
      </div>
      <div className="descriptor" style={color(level)}>
        <b>{LEVELS[level]}</b>
        <p>{DESCRIPTIONS[level]}</p>
      </div>
      <div className="actions right">
        <button className="btn" onClick={cancel}>
          Отмена
        </button>
        <button className="btn primary" onClick={() => save(agent, map, level)}>
          <Check />
          Сохранить
        </button>
      </div>
    </>
  )
}

export function Graphics({ prefs, update, benchmark }) {
  return (
    <>
      <h2 id="modal-title">Настройки графики</h2>
      <p>Качество эффектов</p>
      <div className="profiles">
        {[0,1,3].map(i => (
          <button key={i} aria-pressed={i === prefs.quality} onClick={() => update({ quality: i })}>
            <span>
              {[1, 2, 3, 4].map((n) => (
                <i style={{ height: 6 + n * 4 }} key={n} className={n <= i + 1 ? 'lit' : ''} />
              ))}
            </span>
            {({0:'Low',1:'Standard',3:'Ultra'})[i]}
          </button>
        ))}
      </div>
      <p className="profile-info">
        {
          [
            'Экономный режим. До 30 кадров в секунду и минимум частиц.',
            'До 60 кадров в секунду, меньше частиц и ниже разрешение.',
            'До 60 кадров в секунду, детальные эффекты и плотные потоки частиц.',
            'До 60 кадров в секунду, максимальная детализация света и частиц.',
          ][prefs.quality]
        }
      </p>
      {[
        ['quiet', 'Уменьшить движение', 'Статичные ячейки и короткие уведомления'],
        ['monitor', 'Счётчик FPS', 'Частота кадров, видимые эффекты и слои'],
      ].map(([key, title, sub]) => (
        <button
          key={key}
          className="switch"
          role="switch"
          aria-checked={prefs[key]}
          onClick={() => update({ [key]: !prefs[key] })}
        >
          <span>
            <b>{title}</b>
            <small>{sub}</small>
          </span>
          <i />
        </button>
      ))}
      {matchMedia('(prefers-reduced-motion: reduce)').matches && (
        <p>В системе включено уменьшение движения. Анимации приостановлены.</p>
      )}
      <button className="btn" onClick={benchmark}>
        Тест производительности
      </button>
    </>
  )
}
export function Bench({ exit, settings, blocked }) {
  const [run, start] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!run || blocked) return
    let frame,
      begin,
      base,
      count = 0,
      painting = false,
      from = 0
    const cancel = () => {
      if (document.hidden) {
        setMessage('Вкладка скрыта. Запусти замер ещё раз.')
        start(false)
      }
    }
    const hide = () => {
      engine.hold(false)
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', cancel)
    }
    const step = (now) => {
      if (!begin) {
        begin = now
        from = engine.totalFrames
      } else count++
      const ms = now - begin
      if (!painting && ms >= 2200) {
        base = Math.round((count * 1000) / ms)
        setMessage('Измеряю частоту кадров с эффектами…')
        engine.hold(false)
        painting = true
        begin = 0
        count = 0
      } else if (painting && ms >= 4200) {
        const full = Math.round((1000 * (engine.totalFrames - from)) / ms)
        setMessage('Частота кадров без эффектов - ' + base + ' FPS. С эффектами - ' + full + ' FPS.')
        start(false)
        return
      }
      frame = requestAnimationFrame(step)
    }
    document.addEventListener('visibilitychange', cancel)
    setMessage('Измеряю частоту кадров без эффектов…')
    engine.hold(true)
    frame = requestAnimationFrame(step)
    return hide
  }, [run, blocked])
  useEffect(() => {
    if (blocked) {
      start(false)
      setMessage('')
    }
  }, [blocked])
  const staticMode = engine.media.matches || engine.quiet

  return (
    <section className="bench stack">
      <div className="row">
        <button className="btn" onClick={exit}>
          <ArrowLeft />
          Назад
        </button>
        <button className="btn" onClick={settings}>
          <SlidersHorizontal />
          Графика
        </button>
      </div>
      <p>390 тестовых ячеек. Прогресс не меняется. Счётчик учитывает только видимые эффекты.</p>
      <div className="bench-line">
        <MonitorReadout inline />
        <button
          className="btn"
          disabled={staticMode}
          onClick={() => {
            start(!run)
            setMessage('')
          }}
        >
          {run ? 'Остановить' : 'Замерить FPS'}
        </button>
        <p role="status">{staticMode ? 'Для замера включи движение.' : message}</p>
      </div>
      <div className="test-grid" data-clip>
        {Array.from({ length: 390 }, (_, i) => {
          const level = (i % 7) + 2
          return (
            <div key={i} className={'rating lv-' + level} style={color(level)} data-hit>
              <RatingFace level={level} flip={!!(i % 2)} />
            </div>
          )
        })}
      </div>
    </section>
  )
}


