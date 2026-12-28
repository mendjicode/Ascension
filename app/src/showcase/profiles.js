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
// Three real poses: beginner, awakened and ultimate. Color grading is
// continuous within each pose; no artificial dimming at the transition.
export const CONTROLLER_LIGHT = [
  [.78,.90], [.84,.94], [.90,.98], [.98,1.02],
  [.93,.98], [1,1.02], [1.05,1.05], [1.02,1.02], [1.08,1.06],
]
function threePoses(id) {
  return Object.fromEntries([0,4,7].map(stage=>[stage,'./showcase/'+id+stage+'.webp']))
}
export const SIGNATURES = {
  Miks: {
    art: threePoses('miks'), evolution: 'three',
    style: 'resonance', title: 'RESONANCE',
    primary: '#f6bc42', secondary: '#bf79ff',
    bio: 'Микс меняет ритм боя звуковыми импульсами и поддерживает команду, помогая ей захватывать пространство.',
  },
  Viper: {
    art: threePoses('viper'), evolution: 'three',
    style: 'venom', title: 'TOXIN',
    primary: '#8fdb35', secondary: '#e3ff8c',
    bio: 'Вайпер управляет токсинами и перекрывает обзор, превращая опасные для противника участки карты в своё преимущество.',
  },
  Breach: {
    art: threePoses('breach'), evolution: 'three',
    style: 'seismic', title: 'FAULT LINE',
    primary: '#ff8b38', secondary: '#ffdf98',
    bio: 'Брич сотрясает поле боя сейсмическими зарядами и оглушает врагов, открывая команде путь через оборону.',
  },
  Fade: {
    art: threePoses('fade'), evolution: 'three',
    style: 'nightmare', title: 'NIGHTFALL',
    primary: '#a17bea', secondary: '#e3a8ff',
    bio: 'Фейд использует страх, чтобы обнаруживать противников и охотиться на них с помощью кошмарных сущностей.',
  },
  Astra: {
    art: threePoses('astra'), evolution: 'three',
    style: 'cosmic', title: 'ASTRAL',
    primary: '#a779ff', secondary: '#ffcf83',
    bio: 'Астра управляет пространством через звёзды. Космическая сила позволяет ей разделять поле боя и диктовать темп раунда.',
  },
  Brimstone: {
    art: threePoses('brimstone'), evolution: 'three',
    style: 'orbital', title: 'COMMAND',
    primary: '#ff9340', secondary: '#ffdb91',
    bio: 'Опытный командир координирует атаки с помощью тактических смоков, стимуляции и орбитальной огневой поддержки.',
  },
  Clove: {
    art: threePoses('clove'), evolution: 'three',
    style: 'rebirth', title: 'REBIRTH',
    primary: '#d982ff', secondary: '#ff94d8',
    bio: 'Клов меняет ход раунда даже после гибели. Призрачные смоки и энергия возрождения делают этого агента непредсказуемым.',
  },
  Harbor: {
    art: threePoses('harbor'), evolution: 'three',
    style: 'tide', title: 'TIDEBREAKER',
    primary: '#36d9d4', secondary: '#e5c777',
    bio: 'Харбор управляет водной стихией, защищает союзников волнами и перекрывает противникам обзор, открывая новые пути.',
  },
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
  Gekko: {
    art: threePoses('gekko'), artFormat: 'portrait', evolution: 'three',
    style: 'gekko', title: 'CREW LEADER',
    primary: '#a4f044', secondary: '#5bd8e8',
    bio: 'Гекко координирует своих компаньонов: Диззи, Бегуна, Кляксу и Треша. Вместе они создают давление и открывают команде пространство.',
  },
  Skye: {
    art: threePoses('skye'), artFormat: 'portrait', evolution: 'three',
    style: 'skye', title: 'WILDERNESS',
    primary: '#80d65b', secondary: '#d8ef9b',
    bio: 'Скай использует природные способности для разведки, ослепления и поддержки союзников, направляя духов зверей в бой.',
  },
  Sova: {
    art: threePoses('sova'), artFormat: 'portrait', evolution: 'three',
    style: 'sova', title: 'HUNTER',
    primary: '#65caff', secondary: '#d9f2ff',
    bio: 'Сова выслеживает противников с помощью разведывательных устройств и поражает цели точными выстрелами из энергетического лука.',
  },
  Tejo: {
    art: threePoses('tejo'), artFormat: 'portrait', evolution: 'three',
    style: 'tejo', title: 'TACTICAL STRIKE',
    primary: '#f4b64f', secondary: '#ffe2a0',
    bio: 'Техо планирует и координирует удары по заданным маршрутам, превращая точную разведку и расчёт в разрушительную огневую поддержку.',
  },
  Chamber: {
    art: threePoses('chamber'), artFormat: 'portrait', evolution: 'three',
    style: 'chamber', title: 'RENDEZVOUS',
    primary: '#e9b64f', secondary: '#b88aff',
    bio: 'Чембер сочетает безупречный стиль с личным арсеналом: мгновенно занимает выгодные позиции и превращает пространство вокруг себя в оружейную галерею.',
  },
  Sage: {
    art: threePoses('sage'), artFormat: 'portrait', evolution: 'three',
    style: 'sage', title: 'RESURRECTION',
    primary: '#55e8d5', secondary: '#b5fff5',
    bio: 'Сейдж управляет жизненной энергией и кристаллами: укрепляет позиции команды, исцеляет союзников и возвращает павших в бой.',
  },
  Killjoy: {
    art: threePoses('killjoy'), artFormat: 'portrait', evolution: 'three',
    style: 'killjoy', title: 'LOCKDOWN',
    primary: '#f2c64b', secondary: '#b68aff',
    bio: 'Киллджой превращает изобретательность в оружие: турели, ловушки и автономные устройства контролируют пространство и запирают противников в зоне ультимейта.',
  },
  Deadlock: {
    art: { ...threePoses('deadlock'), 7: './showcase/deadlock7.png' }, artFormat: 'portrait', evolution: 'three',
    style: 'deadlock', title: 'ANNIHILATION',
    primary: '#63baff', secondary: '#d9f3ff',
    bio: 'Дедлок управляет нанонитями и сенсорными системами, создавая смертельно опасные зоны контроля и опутывая противников неразрывной сетью.',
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
