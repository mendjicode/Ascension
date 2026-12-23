// The 120 x 46 luminous surface sits at (4,4). The outer 4 units belong
// to the ornament. No painted panel crosses the number or the progress bar.
import { mkdirSync, writeFileSync } from 'node:fs'
const root = new URL('../public/frames/', import.meta.url)
mkdirSync(root, { recursive: true })
const palettes = [
  [],
  [],
  ['#072b25', '#119265', '#68ffae', '#ccffec'],
  ['#071c40', '#117ee6', '#35e6ff', '#d7ffff'],
  ['#210e44', '#7642ca', '#cc8aff', '#f4e3ff'],
  ['#390c34', '#ba2983', '#ff76d3', '#ffe8fa'],
  ['#381604', '#b26413', '#ffca45', '#fff6c1'],
  ['#37031d', '#b60b34', '#ff3944', '#ffdad5'],
  ['#231c51', '#a58bf2', '#90ecff', '#ffffff'],
]
function art(level) {
  const [ink, shade, light, white] = palettes[level]
  const line = (d, c = light, w = 1) =>
    '<path d="' + d + '" stroke="' + c + '" stroke-width="' + w + '" fill="none"/>'
  const plate = (d, c = 'url(#metal)', s = ink) =>
    '<path d="' + d + '" fill="' + c + '" stroke="' + s + '" stroke-width=".68"/>'
  const gem = (x, y, w, h) =>
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    w +
    ' ' +
    h +
    ')"><path d="M-1 0 0-1 1 0 0 1Z" fill="' +
    white +
    '"/><path d="M0-1 1 0 0 1Z" fill="' +
    light +
    '"/><path d="M-1 0H1L0 1Z" fill="' +
    shade +
    '"/><path d="M0-.78.49 0 0 .76-.54 0Z" fill="' +
    white +
    '"/></g>'
  const pair = (s) => s + '<g transform="translate(128 0) scale(-1 1)">' + s + '</g>'
  const four = (s) => pair(s + '<g transform="translate(0 54) scale(1 -1)">' + s + '</g>')
  const rail = 'M4 27V11L11 4H64'
  const base = four(line(rail, ink, 2.4) + line(rail, 'url(#edge)', 1))
  let parts
  switch (level) {
    case 2:
      parts =
        base +
        four(
          line('M5 18Q4 6 19 5L31 5', light, 1.3) +
            line('M8 13Q14 5 23 8L34 5', light, 0.6) +
            plate('M3 16Q4 3 19 4Q10 7 3 16Z'),
        ) +
        pair(gem(4, 27, 2.3, 4))
      break
    case 3:
      // Four separate lightning brackets. Never use a single filled clip polygon.
      parts =
        base +
        four(
          plate('M2 19V10L10 2H33L26 6H13L8 11V14Z') +
            line('M3 16V10L10 3H28', white, 1.15) +
            line('M13 8H29L33 5H42', light, 0.9) +
            line('M37 3H44', white, 1.25),
        ) +
        pair(plate('M1 34 8 18 8 25 14 21 5 37 7 29Z') + line('M3 31 7 22 7 27 11 25', white, 1.1))
      break
    case 4:
      parts =
        four(
          line('M5 27Q1 1 29 5Q43 8 58 4H64', light, 1.2) +
            line('M2 22Q7 7 34 3T55 5', white, 0.7) +
            line('M8 23Q12 6 29 9', light, 0.7) +
            gem(23, 5, 3.8, 3.4),
        ) +
        pair(plate('M8 17Q1 27 9 37Q-6 28 8 17Z') + gem(9, 27, 3, 5)) +
        gem(64, 5, 5, 4)
      break
    case 5:
      parts =
        base +
        four(
          plate('M2 17 6 3 24 2 15 9Z') +
            plate('M4 15 11 2 16 7Z', white) +
            plate('M11 2 24 2 16 7Z', light) +
            line('M17 10 25 6H43', white, 0.8) +
            gem(30, 4, 3.3, 2.2),
        ) +
        pair(gem(5, 27, 4.6, 10) + gem(11, 27, 2.6, 5)) +
        gem(64, 5, 7, 4.5)
      break
    case 6:
      parts =
        base +
        four(
          plate('M2 20V8H8V2H36L31 7H14V13H8V20L5 23Z') +
            line('M4 19V10H10V4H31', white, 1.3) +
            line('M9 17V14H16V9H29', light, 1) +
            line('M36 6H52', light, 0.9) +
            gem(10, 10, 3.5, 3.5),
        ) +
        pair(gem(5, 27, 4.5, 6)) +
        plate('M47 3 58 4 54 1 64 4 74 1 70 4 81 3 70 8H58Z') +
        gem(64, 5, 5, 4.7)
      break
    case 7:
      parts =
        base +
        four(
          plate('M1 23 3 5 11 8 26 1 23 5 44 2 32 8 20 7 11 15 12 10Z') +
            line('M2 19 5 8 11 9 23 3', white, 1) +
            line('M17 12 26 8 36 8 45 4', light, 1.4) +
            plate('M35 10 43 4 53 3Z', light),
        ) +
        pair(plate('M1 15 15 27 1 39 5 27Z') + line('M3 19 11 27 3 35', white, 1.1) + gem(5, 27, 3, 5)) +
        gem(64, 4, 8, 3.6)
      break
    case 8:
      parts =
        base +
        four(
          plate('M1 18 4 2 13 6 31 1 23 6 41 2 32 8 17 9 9 16 10 10Z') +
            line('M2 14 5 4 13 7 26 3', white, 1.45) +
            line('M12 16 20 10 35 9 43 5 53 5', light, 0.92) +
            gem(14, 7, 4, 5) +
            gem(44, 4, 3, 2.8),
        ) +
        pair(
          plate('M2 12 16 25 19 27 16 29 2 42 5 32 1 27 5 22Z') +
            line('M4 17 14 27 4 37', white, 1) +
            gem(7, 27, 6.6, 10.6) +
            gem(18, 27, 2.5, 3.6),
        ) +
        plate('M42 2 57 4 53 1 64 4 75 1 71 4 86 2 73 9H55Z') +
        gem(64, 5, 6, 5) +
        gem(64, 50, 5, 3.5)
  }
  const colors =
    level === 8
      ? [light, white, '#ffbaff', white, '#fff5b4', light, white]
      : [shade, white, light, shade, light, white]
  const stops = colors
    .map((c, i) => '<stop offset="' + i / (colors.length - 1) + '" stop-color="' + c + '"/>')
    .join('')
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 54" preserveAspectRatio="none" fill="none" stroke-linejoin="round"><defs><linearGradient id="metal" x2="90%" y2="60%">' +
    stops +
    '</linearGradient><linearGradient id="edge" x2="100%"><stop stop-color="' +
    white +
    '"/><stop offset="1" stop-color="' +
    light +
    '" stop-opacity=".55"/></linearGradient></defs>' +
    parts +
    '</svg>'
  )
}
for (let n = 2; n <= 8; n++) writeFileSync(new URL(n + '.svg', root), art(n))
