import INITIAL from './fixture.json' with {type:'json'}
import test from 'node:test'
import assert from 'node:assert/strict'
import { AGENTS, ACTIVE, MAPS, MAINS, STORAGE_KEY, validateData, statistics, changeScore } from '../src/data.js'
import { ACHIEVEMENTS, achievementProgress, achievementCount, unlockAchievements, validateMains } from '../src/achievements.js'
import { openData, commit } from '../src/storage.js'
const at='2026-12-22T00:00:00.000Z'
const later='2026-12-23T00:00:00.000Z'
const empty=()=>({version:2,scores:{},notes:{},history:[]})
function fill(agents,maps,n) {
 const d=empty()
 for(const a of agents)for(const m of maps)d.scores[a+'|'+m]=n
 return d
}
const all=AGENTS.map(a=>a.name)
const examples = {
 first:fill(['Omen'],[ACTIVE[0]],1),
 ten:fill(['Omen'],ACTIVE.slice(0,2),5),
 level3:fill(['Omen'],[ACTIVE[0]],3),
 level5:fill(['Omen'],[ACTIVE[0]],5),
 level8:fill(['Omen'],[ACTIVE[0]],8),
 'three-maps':fill(['Omen'],ACTIVE.slice(0,3),1),
 cartographer:fill(['Omen'],ACTIVE,1),
 terrain:fill(['Omen'],ACTIVE,2),
 specialist:fill(['Omen'],ACTIVE.slice(0,3),5),
 universal:fill(['Omen'],ACTIVE,3),
 absolute:fill(['Omen'],ACTIVE,8),
 loyalty:fill(['Omen'],MAPS,8),
 'first-agent':fill(['Omen'],ACTIVE,1),
 collector:fill(all.slice(0,5),[ACTIVE[0]],1),
 roster:fill(all,[ACTIVE[0]],1),
 versatile:fill(all.slice(0,5),ACTIVE,3),
 'four-pillars':{...empty(),mains:MAINS,mainsConfirmed:true},
 'one-of-each':empty(),
 'first-master':fill(['Omen'],ACTIVE,3),
 'main-specialist':fill(['Omen'],ACTIVE,5)
}
test('20 unique definitions with each achievement unlockable',()=>{
 assert.equal(ACHIEVEMENTS.length,20)
 assert.equal(new Set(ACHIEVEMENTS.map(a=>a.id)).size,20)
 for(const a of ACHIEVEMENTS){
   assert.ok(unlockAchievements(examples[a.id],at).data.achievements[a.id],a.id)
   if(a.id!=='one-of-each') assert.ok(!unlockAchievements(empty(),at).data.achievements[a.id],a.id+' false positive')
 }
})
test('Lower thresholds, role coverage, archive and scope rules',()=>{
 assert.equal(achievementCount(unlockAchievements(empty(),at).data),1)
 assert.ok(!unlockAchievements(fill(['Omen'],ACTIVE,8),at).data.achievements.loyalty)
 assert.ok(!unlockAchievements(fill(['Omen'],ACTIVE.slice(0,6),3),at).data.achievements.universal)
 assert.ok(!unlockAchievements(fill(['Omen'],ACTIVE.slice(0,2),5),at).data.achievements.specialist)
 assert.ok(!unlockAchievements(fill(['Omen'],ACTIVE,2),at).data.achievements['first-master'])
 assert.ok(!unlockAchievements(fill(['Astra'],ACTIVE,5),at).data.achievements['main-specialist'])
 assert.equal(achievementCount(unlockAchievements({...fill(all,MAPS,8),mainsConfirmed:true},at).data),20)
})
test('Unlock timestamps persist even after lowering scores and changing mains',()=>{
 const first=unlockAchievements(fill(['Omen'],ACTIVE,8),at).data
 const next=unlockAchievements({...first,scores:{},mains:['Astra','Fade','Sage','Jett']},later)
 assert.equal(next.newly.length,0)
 assert.deepEqual(next.data.achievements,first.achievements)
})
test('Mains validation and backup migration preserve original scores, notes, history',()=>{
 const source={...INITIAL,version:1,notes:{'Omen|Bind':'note'}}
 const migrated=unlockAchievements(validateData(source),at).data
 assert.deepEqual(migrated.scores,source.scores)
 assert.deepEqual(migrated.notes,source.notes)
 assert.deepEqual(migrated.history,source.history)
 const switched=unlockAchievements({...migrated,mains:validateMains(['Astra','Fade','Sage','Jett']),mainsConfirmed:true},later).data
 assert.deepEqual(validateData(JSON.parse(JSON.stringify(switched))),switched)
 for(const invalid of [['Omen','Astra','Sage','Jett'],['Fake','Fade','Sage','Jett'],['Omen'],['Omen','Fade','Sage','Jett','Viper']]){
  assert.throws(()=>validateMains(invalid))
  assert.throws(()=>validateData({...source,mains:invalid}))
 }
 assert.throws(()=>validateData({...source,achievements:{first:'not-a-date'}}))
 const values=new Map([[STORAGE_KEY,JSON.stringify(source)]])
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}
 const initial=openData(storage)
 commit(storage,initial.raw,switched)
 assert.deepEqual(openData(storage).data,switched)
})
test('Progress statistics include zero scores and respect selected map scope',()=>{
 const d=fill(['Omen'],ACTIVE.slice(0,2),3)
 const st=statistics(d,['Omen'],ACTIVE)
 assert.equal(st.points,6)
 assert.equal(st.average,6/7)
 assert.deepEqual(st.counts,[5,0,0,2,0,0,0,0,0])
 assert.equal(statistics(d,['Omen'],MAPS).total,13)
 assert.equal(statistics(d,[],[]).percent,0)
})
