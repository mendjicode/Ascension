import test from 'node:test'
import assert from 'node:assert/strict'
import { plaques, contours } from '../src/effects/plaque.js'
import { LEVELS } from '../src/data.js'

test('Each matrix tier changes the silhouette even without color or motion', () => {
  assert.equal(plaques.length, LEVELS.length)
  const outlines = plaques.map(p => {
    const svg = decodeURIComponent(p['--plate'].split(',')[1].slice(0, -2))
    assert.match(svg, /viewBox="0 0 120 54"/)
    assert.match(svg, /scale\(-1 1\)/)
    assert.doesNotMatch(svg, /undefined|NaN|<script/)
    return svg.match(/<path d="([^"]+)"/)[1]
  })
  assert.equal(new Set(outlines).size, LEVELS.length)
})

test('Matrix plates keep the gaps transparent in both idle and animated modes', () => {
  for (const [level, plate] of plaques.entries()) {
    const frame = decodeURIComponent(plate['--plate'].split(',')[1].slice(0,-2))
    const mask = decodeURIComponent(plate['--cut'].split(',')[1].slice(0,-2))
    assert.doesNotMatch(frame, /#12151f|#090e20|<rect/)
    assert.match(mask, /viewBox="4 4 112 46"/)
    assert.ok(mask.includes(contours[level]))
    assert.ok(frame.includes(contours[level].slice(0,-1)))
  }
})
