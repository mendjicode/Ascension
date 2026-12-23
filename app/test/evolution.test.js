import INITIAL from './fixture.json' with {type:'json'}
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { AGENTS, ACTIVE, MAPS, statistics, KEY, changeScore } from '../src/data.js'
import { STAGES, stageOf, SIGNATURES, profileOf, poseOf, direction } from '../src/showcase/profiles.js'

test('Evolution uses exact thresholds without rounding, including 7.99 and 8', () => {
  assert.equal(STAGES.length, 9)
  for (let n = 0; n < 9; n++) {
    assert.equal(stageOf(n), n)
    assert.equal(stageOf(n - 0.001), Math.max(n - 1, 0))
    assert.equal(stageOf(n + 0.99), n)
  }
  assert.equal(stageOf(100), 8)
  assert.equal(stageOf(-3), 0)
})
test('Every reachable point total in either pool selects the correct stage', () => {
  for (const maps of [ACTIVE, MAPS]) {
    for (let points = 0; points <= 8 * maps.length; points++) {
      const scores = Object.fromEntries(
        maps.map((m, i) => [KEY('Omen', m), Math.min(8, Math.max(0, points - i * 8))]),
      )
      const st = statistics({ scores }, ['Omen'], maps)
      assert.equal(st.points, points)
      assert.equal(stageOf(st.average), (points - (points % maps.length)) / maps.length)
      assert.equal(stageOf(st.average) === 8, points === maps.length * 8)
    }
  }
})
test('Score change moves stage in both directions without adding storage fields', () => {
  const base = { ...INITIAL, scores: Object.fromEntries(ACTIVE.map((m) => [KEY('Neon', m), 8])) }
  const stage = (data, maps = ACTIVE) => stageOf(statistics(data, ['Neon'], maps).average)
  const lower = changeScore(base, 'Neon', ACTIVE[0], 7)
  const upper = changeScore(lower, 'Neon', ACTIVE[0], 8)
  assert.equal(stage(lower), 7)
  assert.equal(stage(upper), 8)
  assert.equal(stage(upper, MAPS), 4)
  assert.deepEqual(Object.keys(upper), Object.keys(base))
  assert.equal(direction(8, 7), 'down')
  assert.equal(direction(7, 8), 'up')
  assert.equal(direction(4, 4), '')
})
function local(path) {
  assert.match(path, /^\.?\/(agents|showcase)\//)
  const bytes = readFileSync('public/' + path.replace(/^\.?\//, ''))
  assert.ok(bytes.length > 250)
  if (path.endsWith('.webp')) assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
}
test('Four custom sets and the other 26 profiles resolve local artwork at all stages', () => {
  assert.equal(AGENTS.length, 30)
  assert.deepEqual(Object.keys(SIGNATURES).sort(), ['Cypher', 'KAY/O', 'Neon', 'Omen'])
  for (const { name, role } of AGENTS) {
    const p = profileOf(name)
    assert.equal(p.role.id, role)
    assert.ok(p.title && p.bio && p.primary && p.secondary)
    const poses = new Set(STAGES.map((_, n) => poseOf(p, n)))
    assert.equal(poses.size, SIGNATURES[name] ? 2 : 1)
    for (const src of poses) local(src)
  }
})
test('Every map in both pools has a standalone miniature', () => {
  MAPS.forEach((map) => local('/showcase/maps/' + map.toLowerCase() + '.webp'))
})
