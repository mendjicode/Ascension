import test from 'node:test'
import assert from 'node:assert/strict'
import {MAINS, benchOf, poolOf, selectPoolAgent, validateBench, validateData, changeScore} from '../src/data.js'
import {unlockAchievements,achievementProgress} from '../src/achievements.js'
import {openData,commit} from '../src/storage.js'
const old={version:2,scores:{'Omen|Bind':4},history:[],notes:{},mains:[...MAINS],mainsConfirmed:true}
const reserves=['Clove','Sova','Killjoy','Jett']
test('legacy saves unchanged, all four roles accept a distinct reserve and normalize order',()=>{
  assert.deepEqual(validateData(old),old)
  assert.deepEqual(benchOf(old),[])
  const data=validateData({...old,bench:[...reserves].reverse()})
  assert.deepEqual(data.bench,reserves)
  assert.deepEqual(poolOf(data),[...MAINS,...reserves])
  assert.deepEqual(validateData({...old,bench:['Sova']} ).bench,['Sova'])
  assert.deepEqual(validateData({...old,bench:[]}).bench,[])
})
test('invalid pools are rejected before saving',()=>{
  for(const bench of [['Clove','Viper'],['Omen'],['Nope'],['Sova','Sova'],['Clove','Sova','Killjoy','Jett','Viper'],null,'Clove'])
    assert.throws(()=>validateBench(bench,MAINS))
  assert.throws(()=>validateData({...old,mains:[],bench:['Clove']}))
  assert.deepEqual(benchOf({mains:MAINS,bench:['Omen','Sova','Tejo','Invalid']}),['Sova'])
  assert.deepEqual(benchOf({mains:[],bench:reserves}),[])
})
test('promotion swaps the two agents, clearing a reserve does not change primary',()=>{
  const pair={main:'Omen',bench:'Clove'}
  assert.deepEqual(selectPoolAgent(pair,'main','Clove'),{main:'Clove',bench:'Omen'})
  assert.deepEqual(selectPoolAgent(pair,'main','Viper'),{main:'Viper',bench:'Clove'})
  assert.deepEqual(selectPoolAgent(pair,'bench',''),{main:'Omen',bench:''})
  assert.equal(selectPoolAgent(pair,'bench','Omen'),pair)
})
test('reserve survives score changes, achievement processing, JSON and local storage',()=>{
  const data=validateData({...old,bench:reserves})
  const base=achievementProgress(old).map(a=>a.value)
  assert.deepEqual(achievementProgress(data).map(a=>a.value),base)
  const updated=unlockAchievements(changeScore(data,'Sova','Bind',5)).data
  assert.deepEqual(updated.bench,reserves)
  const values=new Map()
  const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}
  commit(storage,null,updated)
  assert.deepEqual(openData(storage).data,updated)
})
