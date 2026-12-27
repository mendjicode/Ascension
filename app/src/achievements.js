import { ACTIVE, MAPS, AGENTS, ROLES, MAINS, getScore, statistics } from './data.js'

const names = AGENTS.map(a => a.name)
export const CATEGORIES = ['Mastery', 'Exploration', 'Specialists', 'Collection', 'Main Agents']
export const RARITIES = ['Common', 'Rare', 'Epic', 'Legendary']
export const mainsOf = data => data.mains ?? MAINS
export function validateMains(mains) {
  if (!Array.isArray(mains) || mains.length !== ROLES.length ||
      !ROLES.every(r => mains.filter(n => r.agents.includes(n)).length === 1))
    throw Error('Выбери ровно одного агента каждой роли.')
  return ROLES.map(r => mains.find(n => r.agents.includes(n)))
}
const define = (id, name, category, rarity, description, target, progress) =>
  ({ id, name, category, rarity, description, target, progress })
export const ACHIEVEMENTS = [
  define('first','Первый шаг',0,0,'Получить первую ненулевую оценку.',1,c=>c.all.started),
  define('ten','Начало пути',0,0,'Набрать 10 очков мастерства на всех картах.',10,c=>c.all.points),
  define('level3','Первое восхождение',0,0,'Достичь 3/8 в любой комбинации агент-карта.',3,c=>c.highest),
  define('level5','Прорыв',0,1,'Достичь 5/8 в любой комбинации агент-карта.',5,c=>c.highest),
  define('level8','Совершенство',0,2,'Достичь 8/8 в любой комбинации агент-карта.',8,c=>c.highest),
  define('three-maps','Первые территории',1,0,'Получить ненулевые оценки на трёх рейтинговых картах.',3,c=>c.mapMax.filter(n=>n>0).length),
  define('cartographer','Картограф',1,1,'Получить ненулевые оценки на каждой рейтинговой карте (любые агенты).',ACTIVE.length,c=>c.mapMax.filter(n=>n>0).length),
  define('terrain','Знакомство с местностью',1,1,'Достичь 2/8 на каждой рейтинговой карте (любые агенты).',ACTIVE.length,c=>c.mapMax.filter(n=>n>=2).length),
  define('specialist','Специалист',2,2,'Достичь 5/8 на трёх рейтинговых картах одного агента.',3,c=>Math.max(...c.agent.map(a=>a.values.filter(n=>n>=5).length))),
  define('universal','Универсал',2,2,'Достичь 3/8 на всех рейтинговых картах одного агента.',ACTIVE.length,c=>Math.max(...c.agent.map(a=>a.values.filter(n=>n>=3).length))),
  define('absolute','Абсолютный контроль',2,3,'Достичь 8/8 на всех рейтинговых картах одного агента.',ACTIVE.length,c=>Math.max(...c.agent.map(a=>a.values.filter(n=>n===8).length))),
  define('loyalty','Верность агенту',2,3,'Набрать 100 очков одним агентом, включая архивные карты (макс. 104).',100,c=>Math.max(...c.agent.map(a=>a.allPoints))),
  define('first-agent','Первый агент',3,0,'Получить ненулевые оценки на всех рейтинговых картах одного агента.',ACTIVE.length,c=>Math.max(...c.agent.map(a=>a.values.filter(n=>n>0).length))),
  define('collector','Коллекционер',3,0,'Получить ненулевые оценки за пять разных агентов на любых картах.',5,c=>c.agent.filter(a=>a.allPoints>0).length),
  define('roster','Полный состав',3,2,'Получить ненулевые оценки за всех агентов на любых картах.',names.length,c=>c.agent.filter(a=>a.allPoints>0).length),
  define('versatile','Разносторонний',3,2,'Достичь среднего 3/8 на рейтинговых картах пяти агентов.',5,c=>c.agent.filter(a=>a.average>=3).length),
  define('four-pillars','Four Pillars',4,0,'Самостоятельно подтвердить состав из четырёх мейнов.',1,c=>c.confirmed?1:0),
  define('one-of-each','One of Each',4,0,'Иметь по одному мейну каждой роли.',4,c=>c.mains.length),
  define('first-master','First Master',4,1,'Достичь среднего 3/8 на рейтинговых картах одного мейна.',3,c=>Math.max(0,...c.mainAverages)),
  define('main-specialist','Main Specialist',4,2,'Достичь среднего 5/8 на рейтинговых картах одного мейна.',5,c=>Math.max(0,...c.mainAverages)),
]
export function achievementProgress(data) {
  const mains = mainsOf(data)
  const agent = names.map(name => ({
    name, values: ACTIVE.map(m=>getScore(data,name,m)),
    average: statistics(data,[name],ACTIVE).average,
    allPoints: statistics(data,[name],MAPS).points,
  }))
  const context = {
    all: statistics(data,names,MAPS),
    highest: Math.max(0,...Object.values(data.scores)),
    mapMax: ACTIVE.map(m=>Math.max(...names.map(n=>getScore(data,n,m)))),
    agent, mains, confirmed: data.mainsConfirmed === true,
    mainAverages: agent.filter(a=>mains.includes(a.name)).map(a=>a.average),
  }
  return ACHIEVEMENTS.map(a=>({...a,value: Math.min(a.target,a.progress(context))}))
}
export function unlockAchievements(data, at = new Date().toISOString()) {
  const achievements = {...data.achievements}
  const newly = []
  for (const a of achievementProgress(data)) {
    if (a.value >= a.target && !achievements[a.id]) {
      achievements[a.id] = at
      newly.push(a)
    }
  }
  const selectedMains = mainsOf(data)
  return { data: {...data,mains:selectedMains.length ? validateMains(selectedMains) : [],mainsConfirmed: data.mainsConfirmed === true,achievements}, newly }
}
export const achievementCount = data => ACHIEVEMENTS.filter(a=>data.achievements?.[a.id]).length
