import { STORAGE_KEY, validateData } from './data.js'
export const PREFERENCES = 'agent-mastery.graphics'
const cloneInitial = () => ({version:2,scores:{},notes:{},history:[],mains:[],mainsConfirmed:false})
export function openData(storage, key = STORAGE_KEY) {
  let raw
  try {
    raw = storage.getItem(key)
    return { raw, data: raw === null ? cloneInitial() : validateData(JSON.parse(raw)), error: '' }
  } catch {
    return {
      raw: undefined,
      damaged: raw,
      data: cloneInitial(),
      error:
        typeof raw === 'string'
          ? 'Не удалось прочитать сохранение. Показана пустая копия, запись отключена.'
          : 'Браузер заблокировал хранилище. Проверь разрешения и перезагрузи страницу.',
    }
  }
}
// Snapshot comparison also protects changes from another tab.
export function commit(storage, latest, data, key = STORAGE_KEY) {
  const before = storage.getItem(key)
  if (latest === undefined || before !== latest)
    throw Error('Данные в браузере изменились. Обнови страницу перед повторной правкой.')
  const next = JSON.stringify(data)
  if (before !== next) storage.setItem(key, next)
  return next
}
export function readPreferences(storage) {
  let raw
  try {
    raw = JSON.parse(storage.getItem(PREFERENCES))
  } catch {}
  return {
    quality: [0, 1, 2, 3].includes(raw?.quality) ? raw.quality : (typeof matchMedia !== 'undefined' && matchMedia('(max-width: 767px)').matches ? 0 : 1),
    quiet: raw?.quiet === true,
    monitor: raw?.monitor === true,
  }
}
