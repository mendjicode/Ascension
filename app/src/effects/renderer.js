import { contours, tracePlate } from './plaque.js'
import vertex from './field.vert?raw'
import fragment from './field.frag?raw'
import blitVert from './blit.vert?raw'
import blitFrag from './blit.frag?raw'

// Shared frame clock. A tier is shaded once per size class and then instanced.
// The two static levels do not allocate render targets.
export const PROFILES = [
  { name: 'Низкое', tile: 88, hero: 440, ratio: 1, quality: 0.23, fps: 30, sparks: 22 },
  { name: 'Среднее', tile: 132, hero: 720, ratio: 1, quality: 0.44, fps: 60, sparks: 48 },
  { name: 'Высокое', tile: 208, hero: 1100, ratio: 1.35, quality: 0.78, fps: 60, sparks: 90 },
  { name: 'Ультра', tile: 316, hero: 1800, ratio: 2, quality: 1, fps: 60, sparks: 164 },
]
const periods = [0, 0, 6.6, 3.8, 9.2, 8.5, 7.3, 4.9, 10.6]
const phase = (tier, clock) => 0.6 + Math.PI * 2 * ((clock / periods[tier]) % 1)
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))

function link(gl, vert, frag, uniforms) {
  const prog = gl.createProgram()
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ]) {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh))
    gl.attachShader(prog, sh)
    gl.deleteShader(sh)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog))
  return { prog, ...Object.fromEntries(uniforms.map((u) => [u, gl.getUniformLocation(prog, u)])) }
}

class GLPainter {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      stencil: false,
      depth: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    })
    if (!gl) throw new Error('WebGL 2 unavailable')
    this.gl = gl
    this.effect = link(gl, vertex, fragment, ['tier', 'time', 'aspect', 'rise', 'cursor', 'focus', 'detail'])
    this.blit = link(gl, blitVert, blitFrag, ['viewport', 'field', 'masks', 'maskRow'])
    // One small alpha atlas for all mastery silhouettes, built once per context.
    const atlas = document.createElement('canvas')
    atlas.width = 224
    atlas.height = 92 * contours.length
    const pen = atlas.getContext('2d')
    for (let tier = 0; tier < contours.length; tier++) {
      pen.fill(tracePlate(tier, 224, 92))
      pen.translate(0, 92)
    }
    this.masks = gl.createTexture()
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.masks)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas)
    gl.activeTexture(gl.TEXTURE0)
    this.targets = new Map()
    this.vao = gl.createVertexArray()
    gl.bindVertexArray(this.vao)
    this.buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer)
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, 16 * i)
      gl.vertexAttribDivisor(i, 1)
    }
    gl.bindVertexArray(null)
    this.type = 'WebGL 2'
  }
  getTarget(key, w, h) {
    const gl = this.gl
    let dest = this.targets.get(key)
    if (!dest) {
      dest = { fbo: gl.createFramebuffer(), texture: gl.createTexture() }
      this.targets.set(key, dest)
      gl.bindTexture(gl.TEXTURE_2D, dest.texture)
      for (let k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
      for (let k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest.fbo)
    if (dest.w !== w || dest.h !== h) {
      gl.bindTexture(gl.TEXTURE_2D, dest.texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dest.texture, 0)
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw Error('Framebuffer incomplete')
      dest.w = w
      dest.h = h
    }
    return dest
  }
  paint(frame) {
    const { gl, effect: e, blit: b } = this
    const { groups, profile, clock, ratio, scale } = frame
    gl.useProgram(e.prog)
    gl.bindVertexArray(null)
    for (const [key, g] of groups) {
      const large = g.kind === 'stage'
      const aspect = g.aspect
      const w = Math.max(
        64,
        Math.round(Math.min(large ? profile.hero : profile.tile, g.w * ratio * 1.35) * scale),
      )
      const h = Math.round(w / aspect)
      const dest = this.getTarget(key, w, h)
      gl.bindTexture(gl.TEXTURE_2D, null)
      gl.viewport(0, 0, w, h)
      gl.uniform1i(e.tier, g.tier)
      gl.uniform1f(e.time, phase(g.tier, clock))
      gl.uniform1f(e.detail, profile.quality)
      gl.uniform1f(e.aspect, aspect)
      gl.uniform1f(e.focus, large ? g.hot * 0.72 : 0)
      gl.uniform2f(e.cursor, g.pointer[0], -g.pointer[1])
      gl.uniform1f(e.rise, g.rise)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      g.texture = dest.texture
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(b.prog)
    gl.uniform2f(b.viewport, frame.width, frame.height)
    gl.uniform1i(b.field, 0)
    gl.uniform1i(b.masks, 1)
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer)
    for (const g of groups.values()) {
      gl.uniform2f(b.maskRow, g.kind === 'plate' ? g.tier : -1, contours.length)
      gl.bindTexture(gl.TEXTURE_2D, g.texture)
      gl.bufferData(gl.ARRAY_BUFFER, g.buffer.subarray(0, g.count * 12), gl.STREAM_DRAW)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, g.count)
    }
    gl.bindVertexArray(null)
  }
  release() {
    const gl = this.gl
    for (const { texture, fbo } of this.targets.values()) {
      gl.deleteTexture(texture)
      gl.deleteFramebuffer(fbo)
    }
    gl.deleteTexture(this.masks)
    gl.deleteProgram(this.effect.prog)
    gl.deleteProgram(this.blit.prog)
    gl.deleteBuffer(this.buffer)
    gl.deleteVertexArray(this.vao)
  }
}

// Systems with no WebGL 2 still get the shader renders. A single, muted
// local WebM runs only when a large stage is visible. Tiny cells sample
// efficient atlases, interpolating adjacent frames in a shared sprite cache.
class StripPainter {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d', { alpha: true })
    this.type = 'Canvas 2D'
    this.images = new Map()
    this.pool = []
    this.video = document.createElement('video')
    this.video.loop = true
    this.video.muted = true
    this.video.playsInline = true
    this.video.preload = 'none'
    this.video.disablePictureInPicture = true
    this.video.className = 'local-motion'
    this.video.setAttribute('aria-hidden', 'true')
    this.video.onerror = () => {
      this.video.hidden = true
    }
  }
  suspend() {
    this.video.pause()
    this.video.remove()
  }
  stage(el, tier) {
    const movie = this.video
    if (movie.parentElement === el && movie.dataset.tier === String(tier)) return
    if (movie.dataset.tier !== String(tier)) {
      movie.dataset.tier = String(tier)
      movie.hidden = false
      movie.src = './vfx/stage-' + tier + '.webm'
    }
    el.append(movie)
    movie.play().catch(() => {})
  }
  sprite(key, w, h, r, plate, img, phase, flip, hover, gain) {
    let sheet = this.pool[key]
    if (!sheet) {
      const canvas = document.createElement('canvas')
      sheet = { canvas, pen: canvas.getContext('2d') }
      this.pool[key] = sheet
    }
    const { canvas, pen } = sheet
    if (canvas.width !== w || canvas.height !== h || sheet.radius !== r || sheet.plate !== plate) {
      sheet.radius = r
      sheet.plate = plate
      canvas.width = w
      canvas.height = h
      if (plate >= 0) pen.clip(tracePlate(plate, w, h))
      else {
        pen.beginPath()
        pen.roundRect(0, 0, w, h, r)
        pen.clip()
      }
    }
    const k = Math.floor(phase)
    const next = (k + 1) % 72
    const z = 1 + hover * 0.063
    pen.save()
    pen.fillStyle = '#070914'
    pen.fillRect(0, 0, w, h)
    pen.translate(w / 2, h / 2)
    pen.scale(flip ? -z : z, z)
    const alpha = Math.min(1, gain * (1 + 0.3 * hover))
    const blend = phase - k
    pen.globalAlpha = alpha
    const size = Math.max(w / 256, h / 112), dw = 256 * size, dh = 112 * size
    pen.drawImage(img, (k % 8) * 256, Math.floor(k / 8) * 112, 256, 112, -dw / 2, -dh / 2, dw, dh)
    pen.globalAlpha = blend * alpha
    pen.drawImage(img, (next % 8) * 256, Math.floor(next / 8) * 112, 256, 112, -dw / 2, -dh / 2, dw, dh)
    pen.restore()
    return canvas
  }
  paint({ groups, width, height, clock, ratio }) {
    const ctx = this.ctx
    const large = [...groups.values()].find(g=>g.kind==='stage')
    if (large) this.stage(large.element, large.tier)
    else if (this.video.parentElement) this.suspend()
    if (this.lastArea) {
      const { x, y, r, d } = this.lastArea
      ctx.clearRect(x, y, r - x, d - y)
    }
    this.lastArea = null
    let x0 = width * ratio,
      y0 = height * ratio,
      x1 = 0,
      y1 = 0
    let poolIndex = 0
    const cache = new Map()
    for (const g of groups.values()) {
      if (g === large) continue
      let img = this.images.get(g.tier)
      if (!img) {
        img = new Image()
        img.src = './vfx/loop-' + g.tier + '.webp'
        this.images.set(g.tier, img)
      }
      if (!img.naturalWidth) continue
      const phase = ((clock / periods[g.tier]) % 1) * 72
      const b = g.buffer
      for (let j = 0; j < g.count; j++) {
        const i = j * 12
        const x = Math.round(b[i] * ratio),
          y = Math.round(b[i + 1] * ratio)
        const w = Math.round(b[i + 2] * ratio),
          h = Math.round(b[i + 3] * ratio)
        const r = b[i + 8] * ratio
        const hover = Math.round(b[i + 10] * 10) / 10
        const plate = g.kind === 'plate' ? g.tier : -1
        const key = [plate, g.tier, w, h, r, b[i + 9], hover, b[i + 11]].join('/')
        let sprite = cache.get(key)
        if (!sprite) {
          sprite = this.sprite(poolIndex++, w, h, r, plate, img, phase, b[i + 11], hover, b[i + 9])
          cache.set(key, sprite)
        }
        const left = Math.round(w * b[i + 4]),
          top = Math.round(h * b[i + 5])
        const sw = Math.round(w * b[i + 6]) - left,
          sh = Math.round(h * b[i + 7]) - top
        if (sw <= 0 || sh <= 0) continue
        if (sw === w && sh === h) ctx.drawImage(sprite, x, y)
        else ctx.drawImage(sprite, left, top, sw, sh, x + left, y + top, sw, sh)
        x0 = Math.min(x, x0)
        x1 = Math.max(x1, x + w)
        y0 = Math.min(y, y0)
        y1 = Math.max(y1, y + h)
      }
    }
    if (x1 > x0) this.lastArea = { x: x0, y: y0, r: x1, d: y1 }
  }
  release() {
    this.suspend()
    this.images.clear()
    this.pool = []
  }
}
function makeLayer() {
  const c = document.createElement('canvas')
  c.className = 'fx-layer'
  c.setAttribute('aria-hidden', 'true')
  return c
}

class Engine {
  constructor() {
    this.items = new Map()
    this.batch = new Map()
    this.groups = new Map()
    this.pointer = [0, 0]
    this.clock = 0
    this.stats = { fps: 0, count: 0, passes: 0, mode: 'Ожидание', scale: 1 }
    this.quality = 2
    this.scale = 1
    this.ms = 0
    this.frames = 0
    this.totalFrames = 0
    this.media = window.matchMedia('(prefers-reduced-motion: reduce)')
    this.dirty = true
    this.wake = () => {
      this.dirty = true
      this.request()
    }
    document.fonts.ready.then(this.wake)
    this.tick = this.tick.bind(this)
    this.resize = new ResizeObserver(this.wake)
    this.io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const info = this.items.get(entry.target)
        if (info) info.visible = entry.isIntersecting
      }
      this.wake()
    })
    this.resize.observe(document.documentElement)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.painter?.suspend?.()
        this.last = 0
        cancelAnimationFrame(this.frame)
        this.frame = null
      } else this.wake()
    })
    window.addEventListener('resize', this.wake)
    window.addEventListener('scroll', this.wake, { passive: true, capture: true })
    this.media.addEventListener('change', this.wake)
  }
  configure(quality, quiet, scope) {
    if (quality !== this.quality) this.scale = 1
    this.scope = scope
    this.quality = quality
    this.quiet = quiet
    this.last = 0
    this.ms = 0
    this.frames = 0
    this.wake()
  }
  mount(el, tier, kind, scope, gain, radius, mirror) {
    const hit = el.closest('[data-hit]') || el.parentElement
    const info = {
      el,
      tier,
      kind,
      scope,
      gain,
      radius,
      mirror: mirror ? 1 : 0,
      hot: 0,
      target: 0,
      visible: false,
      hit,
      clip: el.closest('[data-clip]'),
      born: performance.now(),
    }
    this.items.set(el, info)
    const enter = () => {
      info.target = 1
    }
    const leave = () => {
      info.target = 0
    }
    const move = (e) => {
      if (!info.rect || kind !== 'stage') return
      this.pointer = [
        clamp((e.clientX - info.rect.x) / info.rect.w - 0.5, -0.5, 0.5),
        clamp((e.clientY - info.rect.y) / info.rect.h - 0.5, -0.5, 0.5),
      ]
    }
    hit.addEventListener('pointerenter', enter)
    hit.addEventListener('pointerleave', leave)
    hit.addEventListener('pointermove', move)
    hit.addEventListener('focusin', enter)
    hit.addEventListener('focusout', leave)
    this.resize.observe(el)
    this.io.observe(el)
    this.wake()
    return () => {
      this.items.delete(el)
      for (const b of this.batch.values()) if (b.element === el) b.element = null
      this.resize.unobserve(el)
      this.io.unobserve(el)
      hit.removeEventListener('pointerenter', enter)
      hit.removeEventListener('pointerleave', leave)
      hit.removeEventListener('pointermove', move)
      hit.removeEventListener('focusin', enter)
      hit.removeEventListener('focusout', leave)
      this.wake()
    }
  }
  hold(value) {
    this.suspended = value
    this.last = 0
    this.ms = 0
    this.frames = 0
    this.wake()
  }
  request() {
    if (!this.frame && !document.hidden) this.frame = requestAnimationFrame(this.tick)
  }
  init(software = false) {
    this.layer?.remove()
    this.layer = makeLayer()
    if (!software) {
      try {
        this.painter = new GLPainter(this.layer)
        this.layer.addEventListener(
          'webglcontextlost',
          (ev) => {
            ev.preventDefault()
            this.init(true)
            this.wake()
          },
          { once: true },
        )
        return
      } catch (error) {
        if (error.message !== 'WebGL 2 unavailable') console.warn('Офлайн-рендеринг', error)
        this.layer = makeLayer()
      }
    }
    this.painter = new StripPainter(this.layer)
  }
  measure() {
    this.dirty = false
    this.active = []
    const root = document.querySelector('[data-output="' + this.scope + '"]') || document.body
    const W = window.innerWidth,
      H = window.innerHeight
    const clips = new Map()
    for (const e of this.items.values()) {
      if (!e.visible || e.scope !== this.scope) continue
      if (e.clip && !clips.has(e.clip)) {
        const rect = e.clip.getBoundingClientRect()
        clips.set(e.clip, {
          l: rect.left + (e.clip.querySelector('[data-lock]')?.offsetWidth || 0),
          r: rect.left + e.clip.clientWidth,
          top: rect.top + (e.clip.querySelector('thead')?.offsetHeight || 0),
          bottom: rect.top + e.clip.clientHeight,
        })
      }
      const c = clips.get(e.clip) || { l: 0, r: W, top: 0, bottom: H }
      const { x, y, width: w, height: h } = e.el.getBoundingClientRect()
      if (
        w < 1 ||
        h < 1 ||
        x + w <= Math.max(0, c.l) ||
        x >= Math.min(W, c.r) ||
        y + h <= Math.max(0, c.top) ||
        y >= Math.min(H, c.bottom)
      )
        continue
      e.rect = {
        x,
        y,
        w,
        h,
        clip: [
          Math.max(0, (c.l - x) / w),
          Math.max(0, (c.top - y) / h),
          Math.min(1, (c.r - x) / w),
          Math.min(1, (c.bottom - y) / h),
        ],
      }
      this.active.push(e)
    }
    if (this.suspended || !this.active.length || document.hidden || this.quiet || this.media.matches) {
      this.painter?.suspend?.()
      if (this.layer) this.layer.hidden = true
      this.last = 0
      this.stats = {
        ...this.stats,
        count: 0,
        passes: 0,
        fps: 0,
        mode: this.quiet || this.media.matches ? 'Статика' : 'Ожидание',
      }
      return false
    }
    if (!this.painter) this.init()
    if (this.layer.parentElement !== root) root.append(this.layer)
    const ratio = Math.min(PROFILES[this.quality].ratio, window.devicePixelRatio || 1)
    if (this.layer.width !== Math.round(W * ratio) || this.layer.height !== Math.round(H * ratio)) {
      this.layer.width = Math.round(W * ratio)
      this.layer.height = Math.round(H * ratio)
    }
    this.width = W
    this.height = H
    this.ratio = ratio
    this.layer.hidden = false
    return true
  }
  tick(now) {
    this.frame = null
    const wasDirty = this.dirty
    if (wasDirty && !this.measure()) return
    const profile = PROFILES[this.quality]
    // Carry the fractional frame interval over on 90/144/165 Hz panels.
    const interval = 1000 / profile.fps
    if (!wasDirty && this.last && now < this.nextTick - 0.85) {
      this.request()
      return
    }
    this.nextTick =
      !this.last || now >= this.nextTick + interval || now < this.nextTick - 0.85
        ? now + interval
        : this.nextTick + interval
    const delta = this.last ? now - this.last : 0
    this.last = now
    this.clock += Math.min(delta, 68) / 1000
    this.groups.clear()
    for (const e of this.active) {
      const { x, y, w, h, clip } = e.rect
      const aspect = Math.max(0.25, Math.round(w / h * 16) / 16)
      const key = e.kind + ':' + e.tier + ':' + aspect
      let g = this.groups.get(key)
      if (!g) {
        if (!this.batch.has(key)) this.batch.set(key, { buffer: new Float32Array(512 * 12) })
        g = this.batch.get(key)
        Object.assign(g, {
          tier: e.tier,
          element: e.el,
          kind: e.kind,
          count: 0,
          w,
          h,
          aspect,
          hot: 0,
          pointer: this.pointer,
          rise: -1,
        })
        this.groups.set(key, g)
      }
      e.hot += (e.target - e.hot) * Math.min(1, Math.max(8, delta) * 0.014)
      g.w = Math.max(w, g.w)
      g.hot = Math.max(e.hot, g.hot)
      if (e.scope === 'reward') g.rise = clamp((now - e.born) / (e.tier === 8 ? 3400 : 1500), 0, 1)
      const b = g.buffer,
        i = 12 * g.count++
      b[i] = x
      b[i + 1] = y
      b[i + 2] = w
      b[i + 3] = h
      b[i + 4] = clip[0]
      b[i + 5] = clip[1]
      b[i + 6] = clip[2]
      b[i + 7] = clip[3]
      b[i + 8] = e.radius
      b[i + 9] = e.gain
      b[i + 10] = e.kind === 'stage' ? e.hot * 0.24 : e.hot
      b[i + 11] = e.mirror
    }
    try {
      this.painter.paint({
        groups: this.groups,
        profile,
        clock: this.clock,
        width: this.width,
        height: this.height,
        ratio: this.ratio,
        scale: this.scale,
      })
    } catch (err) {
      if (this.painter instanceof GLPainter) {
        console.warn(err)
        this.painter.release()
        this.init(true)
        this.wake()
        return
      }
      throw err
    }
    ++this.totalFrames
    if (delta > 0) {
      this.ms += delta
      this.frames++
    }
    if (this.ms >= 1000) {
      const fps = (this.frames * 1000) / this.ms
      this.stats = {
        fps: Math.round(fps),
        count: this.active.length,
        passes: this.groups.size,
        mode: this.painter.type,
        scale: this.scale,
      }
      if (fps < profile.fps * 0.79) this.scale = Math.max(0.56, this.scale - 0.12)
      else if (fps > profile.fps * 0.96) this.scale = Math.min(1, this.scale + 0.04)
      this.ms = 0
      this.frames = 0
    }
    this.request()
  }
}
export const engine = new Engine()
