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
test('Twelve custom sets and the other 18 profiles resolve local artwork at all stages', () => {
  assert.equal(AGENTS.length, 30)
  assert.deepEqual(Object.keys(SIGNATURES).sort(), ['Astra', 'Breach', 'Brimstone', 'Clove', 'Cypher', 'Fade', 'Harbor', 'KAY/O', 'Miks', 'Neon', 'Omen', 'Viper'])
  for (const { name, role } of AGENTS) {
    const p = profileOf(name)
    assert.equal(p.role.id, role)
    assert.ok(p.title && p.bio && p.primary && p.secondary)
    const poses = new Set(STAGES.map((_, n) => poseOf(p, n)))
    assert.equal(poses.size, p.evolution === 'three' ? 3 : SIGNATURES[name] ? 2 : 1)
    for (const src of poses) local(src)
  }
})
test('Every map in both pools has a standalone miniature', () => {
  MAPS.forEach((map) => local('/showcase/maps/' + map.toLowerCase() + '.webp'))
})

test('New three-pose agents have 0–3, 4–6 and 7–8 art with individual styles', () => {
  const styles = {Astra:'cosmic',Brimstone:'orbital',Clove:'rebirth',Harbor:'tide',Miks:'resonance',Viper:'venom',Breach:'seismic',Fade:'nightmare'}
  for (const [agent, style] of Object.entries(styles)) {
    const p = profileOf(agent)
    assert.equal(p.style, style)
    for (let n=0;n<=8;n++) {
      const expected = n < 4 ? 0 : n < 7 ? 4 : 7
      assert.equal(poseOf(p,n),'./showcase/'+agent.toLowerCase()+expected+'.webp')
    }
  }
})

test('All new controller effects render every stage and quality without invalid geometry', async () => {
  const {drawControllerEnergy} = await import('../src/showcase/controllerEnergy.js')
  const methods = ['clearRect','save','restore','fillRect','beginPath','moveTo','lineTo','bezierCurveTo','quadraticCurveTo','ellipse','stroke','fill','closePath','translate','rotate','scale']
  for (const agent of ['Astra','Brimstone','Clove','Harbor','Miks','Viper','Breach','Fade']) {
    const profile=profileOf(agent)
    for (let quality=0;quality<4;quality++) {
      const counts=[]
      for(let stage=0;stage<=8;stage++) {
        let calls=0,depth=0
        const ctx=Object.fromEntries(methods.map(name=>[name,(...args)=>{
          assert.ok(args.filter(v=>typeof v==='number').every(Number.isFinite))
          if(name==='save') depth++
          if(name==='restore') depth--
          assert.ok(depth>=0)
          calls++
        }]))
        ctx.createRadialGradient=(...args)=>{
          assert.ok(args.every(Number.isFinite));assert.ok(args[5]>0)
          calls++;return {addColorStop(){}}
        }
        drawControllerEnergy(ctx,profile,stage,19.5,quality)
        assert.equal(depth,0)
        counts.push(calls)
      }
      assert.equal(counts[0],1)
      assert.ok(counts[1]>1)
      assert.ok(counts[8]>counts[1])
    }
  }
})
