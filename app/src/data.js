import { cleanCommunity } from './community.js'
import initial from './initial.json' with { type: 'json' }
export const ROLES = [
  {
    id: 'controller',
    name: 'Контроллеры',
    singular: 'Контроллер',
    symbol: '◈',
    color: '#b19cff',
    agents: ['Astra', 'Brimstone', 'Clove', 'Harbor', 'Miks', 'Omen', 'Viper'],
  },
  {
    id: 'initiator',
    name: 'Инициаторы',
    singular: 'Инициатор',
    symbol: '✧',
    color: '#68cbf5',
    agents: ['Breach', 'Fade', 'Gekko', 'KAY/O', 'Skye', 'Sova', 'Tejo'],
  },
  {
    id: 'sentinel',
    name: 'Стражи',
    singular: 'Страж',
    symbol: '⬡',
    color: '#5ad9b4',
    agents: ['Chamber', 'Cypher', 'Deadlock', 'Killjoy', 'Sage', 'Veto', 'Vyse'],
  },
  {
    id: 'duelist',
    name: 'Дуэлянты',
    singular: 'Дуэлянт',
    symbol: '✦',
    color: '#ff8390',
    agents: ['Hush', 'Iso', 'Jett', 'Neon', 'Phoenix', 'Raze', 'Reyna', 'Waylay', 'Yoru'],
  },
]
export const AGENTS = ROLES.flatMap((role) => role.agents.map((name) => ({ name, role: role.id })))
export const ACTIVE = ['Abyss', 'Bind', 'Corrode', 'Haven', 'Lotus', 'Summit', 'Sunset']
export const ARCHIVE = ['Ascent', 'Breeze', 'Fracture', 'Icebox', 'Pearl', 'Split']
export const MAPS = [...ACTIVE, ...ARCHIVE]
export const MAINS = ['Omen', 'KAY/O', 'Cypher', 'Neon']
// Optional reserve agents: at most one per role, distinct from its main.
export function validateBench(bench, mains = MAINS) {
  if (!Array.isArray(bench) || bench.length > ROLES.length ||
      bench.some(n => !ROLES.some(r => r.agents.includes(n) &&
        r.agents.some(a => mains.includes(a))) || mains.includes(n)) ||
      ROLES.some(r => bench.filter(n => r.agents.includes(n)).length > 1))
    throw Error('Выбери не более одного запасного агента каждой роли, отличного от мейна.')
  return ROLES.flatMap(r => bench.filter(n => r.agents.includes(n)))
}
// Tolerant reader for legacy snapshots and untrusted public profile stats.
export function benchOf(data) {
  const mains = Array.isArray(data.mains) ? data.mains : data.mains === undefined ? MAINS : []
  const bench = Array.isArray(data.bench) ? data.bench : []
  return ROLES.flatMap(r => {
    if (!r.agents.some(n => mains.includes(n))) return []
    const candidate = r.agents.find(n => bench.includes(n) && !mains.includes(n))
    return candidate ? [candidate] : []
  })
}
export const poolOf = data => [...(data.mains ?? MAINS), ...benchOf(data)]
// Selecting the other slot's agent swaps places rather than losing a selection.
export function selectPoolAgent(pair, slot, name) {
  if (slot === 'main') return {main:name,bench:pair.bench===name?pair.main:pair.bench}
  if (!pair.main || name===pair.main) return pair
  return {...pair,bench:name}
}
export const MAX_LEVEL = 8
export const LEVELS = [
  'Не изучен',
  'Новичок',
  'Основы',
  'Практик',
  'Опытный',
  'Специалист',
  'Эксперт',
  'Мастер',
  'Абсолютное мастерство',
]
export const DESCRIPTIONS = [
  'Не изучал агента на этой карте.',
  'Знаком с картой и основными способностями.',
  'Знаю базовые позиции и приёмы.',
  'Уверенно использую базовые раскидки и сетапы.',
  'Знаю продвинутые приёмы для атаки и защиты.',
  'Гибко применяю способности в разных ситуациях.',
  'Владею большим арсеналом и стабильно реализую его в матчах.',
  'Адаптируюсь к любому темпу и составу команды.',
  'Практически полное мастерство агента на карте.',
]
export const COLORS = [
  '#717788',
  '#d6ecff',
  '#55e49a',
  '#43caff',
  '#b28aff',
  '#ff79d2',
  '#ffd36c',
  '#ff5367',
  '#ffffff',
]
export const KEY = (agent, map) => agent + '|' + map
export const INITIAL = initial
export const STORAGE_KEY = 'agent-mastery.v1'
export const getScore = (data, a, m) => data.scores[KEY(a, m)] ?? 0
const validKey = (k) => AGENTS.some((a) => MAPS.some((m) => KEY(a.name, m) === k))
export function validateData(input) {
  if (
    !input ||
    typeof input !== 'object' ||
    ![1, 2].includes(input.version) ||
    !input.scores ||
    typeof input.scores !== 'object' ||
    Array.isArray(input.scores)
  )
    throw Error('Неверный формат резервной копии. Ожидается версия 1 или 2.')
  const scores = {},
    notes = {}
  for (const [k, v] of Object.entries(input.scores)) {
    if (!validKey(k) || !Number.isInteger(v) || v < 0 || v > MAX_LEVEL)
      throw Error('Некорректная оценка: ' + k)
    if (v) scores[k] = v
  }
  const sourceNotes = input.notes ?? {}
  if (typeof sourceNotes !== 'object' || Array.isArray(sourceNotes) || sourceNotes === null)
    throw Error('Некорректные заметки.')
  for (const [k, v] of Object.entries(sourceNotes)) {
    if (!validKey(k) || typeof v !== 'string' || v.length > 10000) throw Error('Некорректная заметка.')
    if (v) notes[k] = v
  }
  const sourceHistory = input.history ?? []
  if (!Array.isArray(sourceHistory)) throw Error('Некорректная история.')
  const history = sourceHistory.map((h) => {
    if (
      !h ||
      !validKey(KEY(h.agent, h.map)) ||
      ![h.from, h.to].every((v) => Number.isInteger(v) && v >= 0 && v <= MAX_LEVEL) ||
      typeof h.at !== 'string' ||
      !Number.isFinite(Date.parse(h.at))
    )
      throw Error('Некорректная запись истории.')
    return { agent: h.agent, map: h.map, from: h.from, to: h.to, at: h.at }
  })
  const result = { version: 2, scores, notes, history }
  if (input.mains !== undefined) {
    if (!Array.isArray(input.mains) || (input.mains.length !== 0 && input.mains.length !== ROLES.length) ||
        (input.mains.length !== 0 && !ROLES.every(r => input.mains.filter(n => r.agents.includes(n)).length === 1)))
      throw Error('Некорректный состав мейнов.')
    result.mains = input.mains.length ? ROLES.map(r => input.mains.find(n => r.agents.includes(n))) : []
  }
  if (input.bench !== undefined) result.bench = validateBench(input.bench, result.mains ?? MAINS)
  if (input.mainsConfirmed !== undefined) {
    if (typeof input.mainsConfirmed !== 'boolean') throw Error('Некорректный статус мейнов.')
    result.mainsConfirmed = input.mainsConfirmed
  }
  if (input.achievements !== undefined) {
    if (!input.achievements || typeof input.achievements !== 'object' || Array.isArray(input.achievements))
      throw Error('Некорректные достижения.')
    result.achievements = {}
    for (const [id, at] of Object.entries(input.achievements)) {
      if (!/^[a-z0-9][a-z0-9-]{0,80}$/.test(id) || typeof at !== 'string' || !Number.isFinite(Date.parse(at)))
        throw Error('Некорректная запись достижения.')
      result.achievements[id] = at
    }
  }
  if (input.community !== undefined) result.community = cleanCommunity(input.community)
  return result
}
export function changeScore(data, agent, map, value, at = new Date().toISOString()) {
  const from = getScore(data, agent, map)
  if (from === value) return data
  if (!validKey(KEY(agent, map)) || !Number.isInteger(value) || value < 0 || value > MAX_LEVEL)
    throw Error('Некорректная оценка')
  const scores = { ...data.scores }
  if (value === 0) delete scores[KEY(agent, map)]
  else scores[KEY(agent, map)] = value
  return { ...data, scores, history: [{ agent, map, from, to: value, at }, ...data.history] }
}
export function statistics(data, agents, maps) {
  const vals = agents.flatMap((a) => maps.map((m) => getScore(data, a, m)))
  const points = vals.reduce((s, v) => s + v, 0)
  return {
    total: vals.length,
    points,
    percent: vals.length ? Math.round((points / (vals.length * MAX_LEVEL)) * 100) : 0,
    started: vals.filter((v) => v > 0).length,
    mastered: vals.filter((v) => v === MAX_LEVEL).length,
    counts: LEVELS.map((_, i) => vals.filter((v) => v === i).length),
    average: vals.length ? points / vals.length : 0,
  }
}

