import test from 'node:test'
import assert from 'node:assert/strict'
import { serve } from '../server.mjs'
import { readFileSync, statSync } from 'node:fs'
import { AGENTS } from '../src/data.js'
async function call(url, method = 'GET', range) {
  const result = {}
  await serve(
    { url, method, headers: { range } },
    {
      writeHead(status, headers) {
        Object.assign(result, { status, headers })
      },
      end(body) {
        result.body = body
      },
    },
  )
  return result
}
test('Local entry point loads bundled JS and CSS without a network dependency', async () => {
  const root = await call('/')
  assert.equal(root.status, 200)
  const html = root.body.toString()
  const files = Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g), (m) => m[1])
  assert.ok(files.length >= 3)
  for (const path of files) {
    assert.match(path, /^\.?\/[^/]/)
    assert.equal((await call(new URL(path, "http://localhost/").pathname)).status, 200)
  }
  assert.equal((await call('/package.json')).status, 404)
  assert.equal((await call('/', 'POST')).status, 405)
})
test('Local release includes the original portraits and high-resolution fallback loops', async () => {
  for (const a of AGENTS) {
    const path = '/agents/' + a.name.toLowerCase().replace('/', '') + '.png'
    assert.deepEqual((await call(path)).body, readFileSync('public' + path))
  }
  for (let tier = 2; tier <= 8; tier++) {
    for (const name of [tier + '.webp', 'loop-' + tier + '.webp', 'stage-' + tier + '.webm']) {
      const path = '/vfx/' + name
      const { status, headers, body } = await call(path, 'HEAD')
      assert.equal(status, 200)
      assert.equal(headers['Content-Length'], statSync('public' + path).size)
      assert.ok(headers['Content-Length'] > 20000)
      assert.equal(body, undefined)
    }
  }
  const partial = await call('/vfx/stage-8.webm', 'GET', 'bytes=0-63')
  assert.equal(partial.status, 206)
  assert.equal(partial.headers['Content-Type'], 'video/webm')
  assert.equal(partial.body.length, 64)
  assert.equal(partial.body.toString('hex', 0, 4), '1a45dfa3')
})
