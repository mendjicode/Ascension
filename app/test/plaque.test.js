import { readFileSync } from 'node:fs'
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

test('Glow artwork has a padded viewport and independent blur region', () => {
  for (const plate of plaques) {
    const svg = decodeURIComponent(plate['--halo'].split(',')[1].slice(0, -2))
    assert.match(svg, /viewBox="-12 -14 144 82"/)
    assert.match(svg, /filterUnits="userSpaceOnUse" x="-12" y="-14" width="144" height="82"/)
    assert.match(svg, /feGaussianBlur stdDeviation="3.1"/)
  }
})

test('Both side lights fade out before reaching their layer boundaries', () => {
  const css = readFileSync(new URL('../src/effects/effects.css', import.meta.url), 'utf8')
  const lights = css.match(/\.rating \.embers\s*\{[^}]+\}/)[0]
  const gradients = [...lights.matchAll(/ellipse ([\d.]+)% ([\d.]+)% at ([\d.]+)% ([\d.]+)%[^;]*?transparent 100%/g)]
  assert.equal(gradients.length, 2)
  for (const gradient of gradients) {
    const [rx, ry, x, y] = gradient.slice(1).map(Number)
    assert.ok(x - rx > 0 && x + rx < 100 && y - ry > 0 && y + ry < 100)
  }
})
