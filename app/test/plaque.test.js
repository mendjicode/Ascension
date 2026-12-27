import test from 'node:test'
import assert from 'node:assert/strict'
import { plaques } from '../src/effects/plaque.js'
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
