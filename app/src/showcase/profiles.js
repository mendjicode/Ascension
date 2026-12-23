import { MAX_LEVEL, ROLES } from '../data.js'

export const STAGES = [
  'UNINITIALIZED',
  'AWAKENING I',
  'AWAKENING II',
  'ASCENSION I',
  'ASCENSION II',
  'TRANSCENDENCE I',
  'TRANSCENDENCE II',
  'TRANSCENDENCE III',
  'ABSOLUTE',
]

export function stageOf(average) {
  return Math.min(MAX_LEVEL, Math.max(0, Math.floor(average)))
}

// Per-stage art direction. The second pose arrives with Transcendence.
// New sets can use the same layout with any number of key poses.
export const LIGHT = [
  [0.69, 0.87],
  [0.83, 0.96],
  [1, 1.02],
  [1.12, 1.07],
  [1.22, 1.12],
  [0.48, 0.75],
  [0.7, 0.87],
  [0.9, 0.96],
  [1.07, 1.03],
]
function artwork(id) {
  return { 0: './showcase/' + id + '0.webp', 5: './showcase/' + id + '8.webp' }
}
export const SIGNATURES = {
  Omen: {
    art: artwork('omen'),
    style: 'shadow',
    title: 'THE SHADOW',
    primary: '#9e71ff',
    secondary: '#67e6ff',
    bio: 'Омен скрывает пути отхода за пеленой тьмы. Пока враг вслепую ищет укрытие, Омен уже за его спиной.',
  },
  'KAY/O': {
    art: artwork('kayo'),
    style: 'machine',
    title: 'MACHINE',
    primary: '#548cff',
    secondary: '#ff4565',
    bio: 'Боевая машина, созданная для охоты на радиантов. KAY/O подавляет способности врагов и открывает путь своей команде.',
  },
  Neon: {
    art: artwork('neon'),
    style: 'speed',
    title: 'SPEED',
    primary: '#3baaff',
    secondary: '#ffda58',
    bio: 'Неон из Филиппин превращает биоэлектричество в скорость. Вспышка, рывок, и она уже по ту сторону вражеской обороны.',
  },
  Cypher: {
    art: artwork('cypher'),
    style: 'intel',
    title: 'INTEL',
    primary: '#81caff',
    secondary: '#ffc766',
    bio: 'Марокканский разведчик Сайфер следит за каждым шагом противника. Одна задетая растяжка выдаёт весь план атаки.',
  },
}

const tactics = {
  controller: [
    'CONTROL',
    'Перекрывай линии обзора и разделяй соперников. Отмечай на картах позиции для выхода на точку и её удержания.',
  ],
  initiator: [
    'SUPPORT',
    'Вскрывай оборону и готовь выход союзников. Сохраняй в заметках точки для разведки и время применения способностей.',
  ],
  sentinel: [
    'DEFENSE',
    'Удерживай важные проходы и прикрывай фланги команды. Отмечай на картах надёжные позиции для защиты и ретейка.',
  ],
  duelist: [
    'ENTRY',
    'Занимай пространство и открывай команде путь на точку. Сохраняй на каждой карте свои маршруты для первой дуэли.',
  ],
}

export function profileOf(agent) {
  const role = ROLES.find((r) => r.agents.includes(agent))
  const [title, bio] = tactics[role.id]
  return {
    role,
    title,
    bio,
    style: 'standard',
    primary: role.color,
    secondary: '#cbdcff',
    portrait: './agents/' + agent.toLowerCase().replace('/', '') + '.png',
    ...SIGNATURES[agent],
  }
}
export function poseOf(profile, stage) {
  const key = Object.keys(profile.art || {})
    .filter((n) => Number(n) <= stage)
    .at(-1)
  return profile.art?.[key] || profile.portrait
}

export function direction(previous, stage) {
  if (previous === stage) return ''
  return stage > previous ? 'up' : 'down'
}
