// Fixed 120 × 54 design space, including 4 units of clearance on each side.
// Build once per tier. Every visible cell reuses the same decoded artwork.
const tiers = [
  ['#252e3d','#424e62','#68748b'],
  ['#344968','#839db9','#dcecff'],
  ['#06554c','#18c69b','#adffe2'],
  ['#093574','#159eff','#94f6ff'],
  ['#422295','#9163ff','#e1baff'],
  ['#871562','#ff48b3','#ffc7f4'],
  ['#8c3507','#ff9b20','#ffef9b'],
  ['#771127','#ff2d54','#ffd4d9'],
  ['#975315','#ffc650','#fff6c1'],
]
// Left-hand cut, polished faces, illuminated seams. Mirrored around the score.
const designs = [
  ['M60 6H5V48H60','',''],
  ['M60 5H14L5 14V40L14 49H60','M5 23V13L14 5H30L26 8H15L8 15Z M5 32L8 39L16 46H27L30 49H14L5 41Z','M15 7H23'],
  ['M60 5H20L16 9H8L5 13V41L8 45H16L20 49H60','M4 13L9 8H17L12 12H9V42H12L17 46H9L4 41Z','M7 17V37 M20 7H34 M20 47H34'],
  ['M60 5H26L22 8H13L5 20V34L13 46H22L26 49H60','M3 15L12 6H30L22 11H14L8 19L16 27L8 35L14 43H22L30 48H12L3 39L10 27Z M13 16L26 27L13 38L19 27Z','M5 16L13 7H24 M5 38L13 47H24 M19 21L26 27L19 33 M30 5H47'],
  ['M60 5H36L29 9H17L8 21V33L17 45H29L36 49H60','M2 27L15 3L22 12L37 4L29 12L18 17L11 27L18 37L29 42L37 50L22 42L15 51Z M17 27L25 16L31 27L25 38Z','M3 27L15 4L11 27L15 50Z M17 27H31L25 16 M34 10L43 5H51 M34 44L43 49H51'],
  ['M60 5H45Q31 14 17 10L6 27L17 44Q31 40 45 49H60','M1 7Q21 8 32 25Q13 24 1 7Z M1 47Q21 46 32 29Q13 30 1 47Z M2 27L11 21L23 27L11 33Z M17 3Q36 14 48 4Q36 23 17 3Z M17 51Q36 40 48 50Q36 31 17 51Z','M3 8Q18 11 31 24 M3 46Q18 43 31 30 M4 27H19 M26 10Q38 15 46 6 M26 44Q38 39 46 48'],
  ['M60 4H31L25 8H12L6 18V36L12 46H25L31 50H60','M3 7L22 13L30 23L13 18Z M3 47L22 41L30 31L13 36Z M2 19L18 23L24 27L18 31L2 35L8 27Z M16 3H40L33 9L25 10Z M16 51H40L33 45L25 44Z M45 5L31 27L45 49L36 27Z','M6 9L21 14L27 21 M6 45L21 40L27 33 M11 27H23 M29 7H37 M29 47H37 M44 7L32 27L44 47'],
  [
    'M60 4H39L33 8H20L9 20V34L20 46H33L39 50H60',
    'M2 3L24 10L35 23L24 18L15 17Z M15 17L24 18L32 27L24 36L15 37L22 27Z M15 37L24 36L35 31L24 44L2 51Z M4 17L15 21L20 27L15 33L4 37L11 27Z M20 8L34 7L42 4H51L43 8L32 12L27 17Z M20 46L27 37L32 42L43 46L52 45L60 50H38L33 47Z',
    'M3 4L22 13L32 21 M3 50L22 41L32 33 M16 17L25 27L16 37 M6 20L14 24L17 27L14 30L6 34 M28 10L33 9L40 5H51 M28 44L39 48H52L60 50'
  ],
  ['M60 4H49L42 9H24L11 27L24 45H42L49 50H60','M1 3Q12 12 33 12L44 23L23 18Z M2 14L30 22L37 28L14 24Z M3 26L26 29L33 34L13 35Z M7 39L30 37L37 40L16 47Z M20 51L39 41L50 49L39 47Z M22 3L44 7L51 17Z','M3 5Q17 14 32 13L41 21 M6 16L29 23L34 27 M7 28L27 31 M12 40L29 38 M27 49L39 43L46 48 M33 6L44 8'],
]
// Bridge outer facets to the inner rail and seat the central jewel on it.
// Coordinates are shared by the artwork, its halo and the moving reflection.
const rails = {
  4: 'M12 27L17 18L25 16L20 27L25 38L17 36Z M17 45L30 41L37 47H52L60 43V50H36Z',
  5: 'M9 27Q17 5 38 11Q23 13 20 27Q23 41 38 43Q17 49 9 27Z M30 43Q46 48 53 45L60 49H44Z',
  6: 'M9 27L22 7L36 6L23 14L32 27L23 40L36 48L22 47Z M32 48L43 44L53 47L60 44V50H38Z',
  7: 'M9 27L17 10L32 9L42 4L30 17L36 27L30 37L42 48L32 45L17 44Z M34 46L52 45L60 41V51H39Z',
  8: 'M10 19L25 9L45 8L33 15L42 27L32 39L48 48L26 45L11 34Z M35 43L46 46L60 40V51H49Z',
}
function frame([edge, facets, seam], n) {
  const [base, mid, light] = tiers[n]
  const metal = n === 7 ? ['#fff','#8492aa','#34405a','#eafaff','#8290ae','#fff']
    : ['#fff',light,base,mid,light,base]
  const half = `<path d="${edge}" stroke="${mid}" fill="none" stroke-width="1.25"/>
    ${rails[n] ? `<path d="${rails[n]}" fill="${base}" stroke="${mid}" stroke-width=".9"/>` : ''}
    ${facets ? `<path d="${facets}" fill="url(#alloy)" stroke="${base}" stroke-width=".65"/>
      <path d="${seam}" stroke="${n===7?'#ff4663':light}" stroke-width="1.25" fill="none"/>` : ''}`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="54" viewBox="0 0 120 54" preserveAspectRatio="none">
    <defs><linearGradient id="alloy" x2="22%" y2="100%">${metal.map((c,i)=>`<stop offset="${i/5}" stop-color="${c}"/>`).join('')}</linearGradient></defs>
    ${half}<g transform="translate(120 0) scale(-1 1)">${half}</g></svg>`
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'
}
// The film covers x=4..116, y=4..50 in the frame. Use the same path for
// CSS, the shared WebGL surface and the software sprite cache.
export const contours = designs.map(([edge]) => edge + 'Z')
function mask(edge) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 4 112 46" preserveAspectRatio="none">
    <path d="${edge}"/><path transform="translate(120 0) scale(-1 1)" d="${edge}"/></svg>`
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'
}
export function tracePlate(tier, w, h) {
  const half = new Path2D(contours[tier])
  const path = new Path2D()
  const sx = w / 112, sy = h / 46
  path.addPath(half, new DOMMatrix([sx,0,0,sy,-4*sx,-4*sy]))
  path.addPath(half, new DOMMatrix([-sx,0,0,sy,116*sx,-4*sy]))
  return path
}
// A separate pre-softened halo, with a transparent border around the artwork.
// Its viewport includes 12 units of horizontal and 14 units of vertical bleed.
function halo([edge, facets], level) {
  const tone = tiers[level][1]
  const half = `<path d="${edge}" fill="none" stroke="${tone}" stroke-width="2.4"/>${facets ? `<path d="${facets} ${rails[level] || ''}" fill="${tone}" fill-rule="nonzero"/>` : ''}`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="82" viewBox="-12 -14 144 82" preserveAspectRatio="none">
    <defs><filter id="soft" filterUnits="userSpaceOnUse" x="-12" y="-14" width="144" height="82"><feGaussianBlur stdDeviation="3.1"/></filter></defs>
    <g filter="url(#soft)">${half}<g transform="translate(120 0) scale(-1 1)">${half}</g></g></svg>`
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'
}
export const plaques = designs.map((design, level) => ({
  '--plate': frame(design, level),
  '--halo': halo(design, level),
  '--cut': mask(contours[level]),
  '--alloy': tiers[level][1],
  '--glint': tiers[level][2],
}))
