// Artwork and all emitter anchors use one design coordinate system.
// The canvas only covers the right 74% of the scene.
const tau = 2 * Math.PI
const { sin, cos } = Math
function glow(c, x, y, r, color, alpha = 1) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, color)
  gradient.addColorStop(0.33, color + '82')
  gradient.addColorStop(1, color + '00')
  c.save()
  c.globalAlpha *= alpha
  c.fillStyle = gradient
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
  c.restore()
}
function stroke(c, path, color, width = 1, opacity = 1) {
  c.save()
  c.globalAlpha *= opacity
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke(path)
  c.restore()
}
function arc(x, y, r, start = 0, end = tau) {
  const path = new Path2D()
  path.arc(x, y, r, start, end)
  return path
}
function line(c, path, color, width = 2) {
  stroke(c, path, color, width * 7, 0.09)
  stroke(c, path, color, width * 2, 0.4)
  stroke(c, path, '#eeffff', width * 0.65, 0.9)
}
function bolt(c, x, y, endX, endY, t, color, width) {
  const phase = Math.floor(t * 7)
  const p = new Path2D()
  p.moveTo(x, y)
  for (let i = 1; i <= 21; i++) {
    const u = i / 21,
      jitter = sin(i * 21.73 + phase * 66.9) * sin(u * Math.PI)
    p.lineTo(
      x + (endX - x) * u + 15 * jitter,
      y + (endY - y) * u + 21 * jitter * cos(phase + i * 38) + 13 * sin(9 * u + t) * sin(Math.PI * u),
    )
  }
  line(c, p, color, width)
}

// Refract a small area of the loaded illustration. Nested moving rings sample
// the underlying pixels at different radii, independent of the UI and pose.
export function paranoia(c, t, s, img) {
  const x = 1225,
    y = 411
  const pulse = 0.5 + 0.5 * sin(3 * t),
    radius = 54 + pulse * 5
  c.save()
  c.translate(x, y)
  if (s >= 7 && img?.naturalWidth) {
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 0.52
    for (let i = 0; i < 6; i++) {
      const r = 94 - i * 9,
        dr = r + sin(t * 3 + i * 1.1) * (s === 8 ? 4 : 2)
      c.save()
      c.clip(arc(0, 0, r))
      c.drawImage(img, x - 448 - dr, y - 20 - dr, dr * 2, dr * 2, -r, -r, r * 2, r * 2)
      c.restore()
    }
  }
  c.globalCompositeOperation = 'source-over'
  c.globalAlpha = 0.44
  c.fillStyle = '#061335'
  c.fill(arc(0, 0, radius))
  c.globalCompositeOperation = 'lighter'
  glow(c, 0, 0, 125, '#008aff', 0.5 + pulse * 0.26)
  glow(c, 0, 0, 58, '#00cbff', 0.85)
  c.globalAlpha = 0.74
  for (let i = 0; i < 5; i++) {
    c.rotate(tau / 5)
    const swirl = new Path2D()
    swirl.moveTo(-2, 9)
    swirl.bezierCurveTo(55, 20, 60, -45, 10, -radius)
    swirl.bezierCurveTo(49, -32, 41, 9, -2, 9)
    c.save()
    c.rotate(t * 1.15 + 0.3 * sin(t + i * 1.7))
    c.scale(0.83 + 0.16 * cos(t + i), 0.84 + 0.16 * sin(2 * t + i))
    c.globalAlpha = 0.43
    c.fillStyle = i % 2 ? '#3ceefe' : '#2386ff'
    c.fill(swirl)
    c.restore()
    stroke(c, arc(0, 0, radius + 4 * sin(t + i), -t, -t + 0.82), '#71edff', 2)
  }
  glow(c, 0, 0, 39 + pulse * 13, '#86ffff')
  glow(c, -5, 9, 21, '#c7ffff')
  for (let i = 0; i < 13; i++) {
    const angle = t * 1.72 + i * 2.39,
      r = 28 + 17 * sin(i * 3 + t)
    glow(c, cos(angle) * r, sin(angle) * r, 3 + (i % 3), '#c4ffff', 0.8)
  }
  c.fillStyle = '#edffff'
  c.fill(arc(0, 0, 11 + 4 * pulse))
  if (s >= 7)
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.58 + i / 2) % 1
      stroke(c, arc(0, 0, radius + 63 * u), '#55eeff', 2 * (1 - u), 0.8 * (1 - u))
    }
  c.restore()
}
function shadow(c, t, s, img) {
  const high = s >= 5
  glow(c, high ? 1291 : 1278, high ? 171 : 130, 58, '#513fff', 0.6 + 0.22 * sin(t * 2))
  if (s >= 2 && !high) {
    const seam = new Path2D('M753 339 Q865 202 1054 167 Q1146 130 1233 216')
    stroke(c, seam, '#9255ff', 3, 0.61)
    glow(c, 1007 + 70 * sin(t), 186 - 16 * sin(t), 88, '#6732ff', 0.46)
  }
  if (s >= 3) {
    for (let i = 0; i < (s >= 7 ? 5 : 2); i++) {
      const k = sin(t * 0.72 + i) * 50,
        y = 270 + i * 31
      const wisp = new Path2D()
      wisp.moveTo(506, y + k)
      wisp.bezierCurveTo(731, 393 + k, 786, 54 + k + 33 * i, 1159, 234 + 14 * i)
      wisp.bezierCurveTo(860, 71 + k + 37 * i, 698, 437 + k, 506, y + k)
      c.fillStyle = i % 2 ? '#4713b655' : '#7344ff36'
      c.fill(wisp)
      stroke(c, wisp, '#7541ff', 1, 0.4)
    }
  }
  if (s >= 4) stroke(c, arc(1220, 259, 248, 3.55, 5.75), '#a277ff', 2, 0.52)
  if (high) paranoia(c, t, s, img)
  if (s === 8) {
    glow(c, 1496, 496, 222, '#721eff', 0.55)
    for (let i = 0; i < 3; i++) {
      const p = new Path2D()
      p.moveTo(1070, 663)
      p.bezierCurveTo(1370, 474 + 55 * sin(t + i), 1530, 681, 1670, 394 + 68 * sin(t * 0.9 + i))
      stroke(c, p, '#8a51ff', 6 - i * 2, 0.54)
    }
  }
}
function machine(c, t, s) {
  const high = s >= 5
  const [x, y] = high ? [1394, 403] : [1381, 391]
  const red = '#ff2046',
    blue = '#2578ff',
    pulse = 0.55 + 0.35 * sin(t * 4.2)
  glow(c, x, y, 55 + 9 * s, blue, pulse)
  if (s >= 2 && !high) {
    glow(c, 1305, 125, 94, blue, 0.58)
    stroke(c, new Path2D('M1269 77 1288 179 1338 122Z'), '#98eaff', 2.4, 0.74)
  }
  if (s >= 3) {
    c.save()
    c.translate(x, y)
    c.rotate(0.83)
    c.scale(1, 0.43)
    for (let i = 0; i < 3; i++) stroke(c, arc(0, 0, 64 + 9 * i, t + i * 2, t + 1.6 + i * 2), blue, 2)
    c.restore()
  }
  if (s >= 4) {
    glow(c, 1070, 162, 200, red, 0.2 + 0.2 * pulse)
    const path = new Path2D('M594 113L629 74H845L865 94V161H594Z')
    if (!high) stroke(c, path, red, 2)
    c.fillStyle = '#ff365e'
    for (let i = 0; i < 10; i++) c.fillRect(619 + i * 12, 113, 8, 7 + 14 * (0.5 + 0.5 * sin(i + t * 5)))
  }
  if (high) {
    glow(c, 1490, 315, 130, red, pulse * 0.5)
    glow(c, x, y, 36, '#51e2ff', pulse)
    stroke(c, arc(1232, 258, 245, 3.65, 5.99), red, 5, pulse)
  }
  if (s >= 6) bolt(c, 596, 200, 780, 366, t, blue, 1.3)
  if (s >= 7) bolt(c, 1585, 586, 1440, 429, t + 0.4, blue, 1.7)
  if (s === 8) {
    bolt(c, 978, 459, 1260, 672, t + 0.2, blue, 1.8)
    glow(c, 1272, 505, 130, red, pulse * 0.48)
    c.save()
    c.translate(1540, 322)
    c.rotate(0.23)
    c.fillStyle = '#ff3052aa'
    c.fillRect(-90, -50 + 100 * ((t * 0.64) % 1), 180, 3)
    c.restore()
  }
}
function speed(c, t, s) {
  const blue = '#1e94ff',
    gold = '#ffd331'
  glow(c, 1108, 203, 100, gold, 0.13 * s + 0.07 * sin(3 * t))
  if (s === 2) bolt(c, 1051, 301, 1177, 158, t * 0.36, blue, 1.3)
  if (s < 3) return
  for (let i = 0; i < s + 1; i++) {
    const u = (t * (0.56 + 0.04 * i) + i * 0.371) % 1,
      x = 1170 - 640 * u,
      y = 60 + i * 41 - u * 260
    const path = new Path2D()
    path.moveTo(x, y)
    path.quadraticCurveTo(x + 125, y + 44, x + 214, y + 143)
    stroke(c, path, i % 4 ? blue : gold, 2 + (i % 4), 0.54 * sin(Math.PI * u))
  }
  if (s >= 4) bolt(c, 976, 226, 676, 58, t * 0.55, blue, 1.4)
  if (s >= 5) glow(c, 1220, 449, 88, blue, 0.38 + 0.18 * sin(5 * t))
  if (s >= 6) bolt(c, 1139, 535, 769, 248, t, blue, 2)
  if (s >= 7) bolt(c, 1644, 377, 1350, 590, t + 0.3, gold, 2)
  if (s === 8) {
    bolt(c, 1060, 291, 1231, 124, t + 0.2, gold, 1.6)
    bolt(c, 1490, 563, 1417, 265, t + 0.46, blue, 1.3)
    glow(c, 1018, 413, 106, blue, 0.74)
  }
}
function intel(c, t, s) {
  const blue = '#3ebaff'
  glow(c, 1289, 164, 45, blue, 0.64 + 0.24 * sin(t * 2))
  if (s >= 2 && s < 5) {
    const y = 188 + 30 * sin(t)
    stroke(c, new Path2D('M1278 163 L597 ' + y), blue, 2, 0.56)
    stroke(c, arc(666, y, 33, t, t + 5), blue, 2)
  }
  if (s < 3) return
  c.save()
  c.translate(810, 165)
  c.transform(1, 0.34, -0.16, 1, 0, 0)
  c.fillStyle = '#238bfa1c'
  c.fillRect(-110, -75, 220, 150)
  c.strokeStyle = '#48c1ff9f'
  c.strokeRect(-110, -75, 220, 150)
  for (let i = -4; i <= 4; i++) c.fillRect(i * 22, -74, 1, 148)
  for (let i = -3; i <= 3; i++) c.fillRect(-109, i * 20, 218, 1)
  c.fillStyle = '#79deffaa'
  c.fillRect(-109 + 216 * ((t * 0.31) % 1), -74, 2, 148)
  if (s >= 4) {
    stroke(c, new Path2D('M-100 -48H-68V-25H-42V24H-17V8H20V-20H66V40H89'), blue, 2, 0.75)
    for (let i = 0; i < 3; i++) {
      const x = -68 + 65 * i,
        y = i % 2 ? 17 : -20
      c.fill(arc(x, y, 3))
      stroke(c, arc(x, y, 6 + 10 * ((t * 0.7 + i * 0.23) % 1)), blue)
    }
  }
  c.restore()
  if (s >= 5) glow(c, 588, 209, 46, blue, 0.55 + 0.23 * sin(t * 3))
  if (s >= 6) {
    c.save()
    c.setLineDash([6, 8])
    c.lineDashOffset = -t * 15
    stroke(
      c,
      new Path2D('M588 209 633 152 695 152 M1488 296 1590 296 1612 265 M1474 448 1517 517H1624'),
      blue,
      1.6,
    )
    c.restore()
  }
  if (s >= 7) {
    const x = 1495 + 24 * sin(t),
      y = 391 + 7 * cos(t)
    c.strokeStyle = '#ffc458'
    c.strokeRect(x - 18, y - 25, 36, 50)
    stroke(c, arc(x, y, 34, t, t + 4.4), blue, 1.7)
    c.fillStyle = '#5be7ff94'
    c.fillRect(1416, 327 + ((t * 0.45) % 1) * 97, 202, 2)
  }
  if (s === 8) {
    for (let i = 0; i < 4; i++)
      stroke(c, arc(588, 209, 45 + 5 * i, t + i * 1.5, t + i * 1.5 + 1.1), i % 2 ? blue : '#ffcc77', 1.8)
    glow(c, 704, 311, 150, blue, 0.32)
  }
}
const emitters = { shadow, machine, speed, intel }
export function drawEnergy(c, profile, s, t, img, quality) {
  c.clearRect(448, 20, 1190, 608)
  if (!s) return
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = 0.55 + (0.45 * s) / 8
  const { style, primary, secondary } = profile
  glow(c, 1010, 161, 330, primary, 0.2)
  if (emitters[style]) emitters[style](c, t, s, img)
  else {
    for (let i = 0; i < s; i++) {
      const start = t * 0.24 + (i * tau) / s
      stroke(c, arc(1194, 331, 265 + i * 4, start, start + 0.39), primary, 2)
    }
  }
  // Deterministic paths keep density stable between quality settings.
  if (s >= 2)
    for (let i = 0; i < s * (3 + quality); i++) {
      const u = (i * 0.618 + t * (0.07 + 0.013 * (i % 6))) % 1
      const x = 553 + ((i * 163) % 1060) + 38 * sin(i + 5 * u),
        y = 640 - 644 * u
      if ((x < 948 && y > 355) || (x > 1170 && x < 1420 && y < 265)) continue
      const color = i % 4 ? primary : secondary
      c.globalAlpha = sin(Math.PI * u) * (0.4 + s * 0.07)
      glow(c, x, y, 6 + (i % 6), color, 0.54)
      c.fillStyle = '#ecffff'
      c.fillRect(x, y, 1.7, (i % 3) + 2)
    }
  c.restore()
}
