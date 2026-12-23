import INITIAL from './fixture.json' with {type:'json'}
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AGENTS,
  ACTIVE,
  MAPS,
  MAINS,
  MAX_LEVEL,
  LEVELS,
  COLORS,
  statistics,
  changeScore,
  getScore,
  validateData,
} from '../src/data.js'
import { statSync } from 'node:fs'
test('All agents have local portrait assets', () => {
  assert.equal(AGENTS.length, 30)
  assert.equal(new Set(AGENTS.map((a) => a.name)).size, 30)
  for (const a of AGENTS)
    assert.ok(
      statSync(new URL('../public/agents/' + a.name.toLowerCase().replace('/', '') + '.png', import.meta.url))
        .size > 100,
    )
  assert.equal(ACTIVE.length, 7)
  assert.equal(MAPS.length, 13)
})
test('Imported snapshot is complete and consistent', () => {
  assert.equal(Object.keys(INITIAL.scores).length, 56)
  assert.equal(INITIAL.history.length, 0)
  assert.deepEqual(validateData(INITIAL), INITIAL)
  assert.equal(getScore(INITIAL, 'Omen', 'Abyss'), 3)
  assert.equal(getScore(INITIAL, 'Cypher', 'Bind'), 2)
})
test('V1 migration preserves every field and rating', () => {
  const v1 = { ...INITIAL, version: 1 }
  assert.deepEqual(validateData(v1), INITIAL)
})
test('All nine tiers and statistics', () => {
  assert.equal(MAX_LEVEL, 8)
  assert.equal(LEVELS.length, 9)
  assert.equal(COLORS.length, 9)
  const scores = {}
  for (const m of ACTIVE) scores['Omen|' + m] = 8
  const s = statistics({ scores }, ['Omen'], ACTIVE)
  assert.equal(s.total, 7)
  assert.equal(s.points, 56)
  assert.equal(s.percent, 100)
  assert.equal(s.mastered, 7)
  assert.equal(s.counts[8], 7)
})
test('Change score up to eight, undo to zero, preserve history', () => {
  let d = changeScore(INITIAL, 'Omen', 'Corrode', 8, '2026-12-22T00:00:00.000Z')
  assert.equal(getScore(d, 'Omen', 'Corrode'), 8)
  assert.equal(getScore(INITIAL, 'Omen', 'Corrode'), 2)
  assert.equal(d.history.length, INITIAL.history.length + 1)
  assert.equal(changeScore(d, 'Omen', 'Corrode', 8), d)
  assert.equal(getScore(changeScore(d, 'Omen', 'Corrode', 0), 'Omen', 'Corrode'), 0)
  assert.deepEqual(validateData(JSON.parse(JSON.stringify(d))), d)
})
test('Malformed imports rejected', () => {
  for (const scores of [{ 'Omen|Bind': 9 }, { 'Fake|Bind': 5 }, { 'Omen|Bind': '5' }])
    assert.throws(() => validateData({ version: 2, scores }))
  assert.throws(() => validateData({ version: 3, scores: {} }))
  assert.throws(() =>
    validateData({
      version: 2,
      scores: {},
      history: [{ agent: 'Omen', map: 'Bind', from: 0, to: 8, at: 'bad' }],
    }),
  )
})
