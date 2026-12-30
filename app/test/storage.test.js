import INITIAL from './fixture.json' with {type:'json'}
import test from 'node:test'
import assert from 'node:assert/strict'
import { STORAGE_KEY, changeScore, validateData, statistics, MAPS, AGENTS } from '../src/data.js'
import { openData, commit, PREFERENCES, readPreferences } from '../src/storage.js'

function browser(raw) {
  const values = new Map()
  if (raw !== undefined) values.set(STORAGE_KEY, raw)
  return { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
}
test('A new player starts with blank scores without writing on load', () => {
  const store = browser()
  const opened = openData(store)
  assert.deepEqual(opened.data, {version:2,scores:{},notes:{},history:[],mains:[],mainsConfirmed:false})
  assert.notEqual(opened.data, INITIAL)
  assert.equal(store.getItem('agent-mastery.v1'), null)
})
for (const version of [1, 2]) {
  test('Existing v' + version + ' data, graphics and notes stay independent across reload', () => {
    const source = {
      ...INITIAL,
      version,
      notes: { 'Omen|Bind': 'Дым B\n00:34 🔗', 'Neon|Split': 'архив' },
      scores: { ...INITIAL.scores, 'Omen|Split': 5 },
    }
    const raw = JSON.stringify(source, null, 2)
    const b = browser(raw)
    const opened = openData(b)
    assert.equal(opened.error, '')
    assert.deepEqual(opened.data, { ...source, version: 2 })
    b.setItem(PREFERENCES, JSON.stringify({ quality: 3, quiet: true, monitor: true }))
    assert.equal(b.getItem(STORAGE_KEY), raw)
    assert.deepEqual(readPreferences(b), { quality: 3, quiet: true, monitor: true })
    const after = changeScore(opened.data, 'KAY/O', 'Abyss', 8)
    commit(b, opened.raw, after)
    const restored = openData(b).data
    assert.deepEqual(restored.notes, source.notes)
    assert.deepEqual(restored.scores, { ...source.scores, 'KAY/O|Abyss': 8 })
    assert.deepEqual(restored.history.slice(1), source.history)
    assert.equal(restored.history[0].from, 3)
    assert.equal(restored.history[0].to, 8)
    assert.deepEqual(validateData(JSON.parse(JSON.stringify(restored))), restored)
  })
}
test('No write after a damaged save, quota exception or simultaneous edit', () => {
  const b = browser('{broken')
  const opened = openData(b)
  assert.ok(opened.error)
  assert.equal(opened.damaged, '{broken')
  assert.throws(() => commit(b, opened.raw, INITIAL))
  assert.equal(b.getItem(STORAGE_KEY), '{broken')
  const other = browser()
  const raw = commit(other, null, INITIAL)
  const newer = changeScore(INITIAL, 'Neon', 'Pearl', 7)
  commit(other, raw, newer)
  assert.throws(() => commit(other, raw, INITIAL))
  assert.deepEqual(openData(other).data, newer)
  const full = browser(raw)
  full.setItem = () => {
    throw new Error('quota')
  }
  assert.throws(() => commit(full, raw, newer), /quota/)
  assert.equal(full.getItem(STORAGE_KEY), raw)
})
test('Every combination and all ratings round-trip including unranked maps', () => {
  const b = browser()
  const all = { version: 2, scores: {}, notes: {}, history: INITIAL.history }
  let i = 0
  for (const { name } of AGENTS)
    for (const m of MAPS) {
      const key = name + '|' + m
      if (i % 9) all.scores[key] = i % 9
      all.notes[key] = '№ ' + i++
    }
  assert.equal(i, 390)
  commit(b, null, all)
  const after = openData(b).data
  assert.deepEqual(after, all)
  assert.equal(
    statistics(
      after,
      AGENTS.map((a) => a.name),
      MAPS,
    ).total,
    390,
  )
})
