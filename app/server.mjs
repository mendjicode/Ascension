import http from 'node:http'
import fs from 'node:fs/promises'
import { exec } from 'node:child_process'
import { resolve, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('./dist/', import.meta.url))
const port = 5173,
  host = '127.0.0.1'
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.webm': 'video/webm',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
}

export async function serve(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405)
    res.end()
    return
  }
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname)
    const target = resolve(root, '.' + (path === '/' ? '/index.html' : path))
    if (!target.startsWith(resolve(root) + sep)) {
      res.writeHead(403)
      res.end('Forbidden')
      return
    }
    const ext = extname(target)
    const bytes = await fs.readFile(target)
    const headers = {
      'Content-Type': mime[ext] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Content-Length': bytes.length,
    }
    if (ext === '.webm') {
      headers['Accept-Ranges'] = 'bytes'
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
      if (range) {
        const offset = Number(range[1]),
          last = Math.min(bytes.length - 1, Number(range[2] || bytes.length - 1))
        if (offset > last) {
          res.writeHead(416, { 'Content-Range': 'bytes */' + bytes.length })
          res.end()
          return
        }
        headers['Content-Length'] = last - offset + 1
        headers['Content-Range'] = 'bytes ' + offset + '-' + last + '/' + bytes.length
        res.writeHead(206, headers)
        res.end(req.method === 'HEAD' ? undefined : bytes.subarray(offset, last + 1))
        return
      }
    }
    res.writeHead(200, headers)
    res.end(req.method === 'HEAD' ? undefined : bytes)
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not found')
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await fs.access(resolve(root, 'index.html'))
  const server = http.createServer(serve)
  server.on('error', (e) => {
    console.error(
      e.code === 'EADDRINUSE' ? 'Port 5173 is already in use. Close the other app and restart.' : e.message,
    )
    process.exitCode = 1
  })
  server.listen(port, host, () => {
    console.log('Ascension 0.5 - http://127.0.0.1:5173/\nKeep this window open while using the tracker.')
    if (process.platform === 'win32' && process.argv.includes('--open')) {
      exec('start "" "http://127.0.0.1:5173/"', (error) => {
        if (error) console.log('Open the address above in your browser.')
      })
    }
  })
}
