// Short, repeatable light pulse without changing layout or delaying the action.
const targetSelector = 'button:not(.backdrop), a.btn, .app-sidebar a:not(.brand), .mobile-nav a, .agent-card, .agent-link, .mobile-agent-link, .explore, .ev-back'

export function installButtonPulse(quiet = false) {
  if (quiet) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const current = new Map()
  function click(event) {
    if (reduce.matches || event.defaultPrevented || !(event.target instanceof Element)) return
    const button = event.target.closest(targetSelector)
    if (!button || button.matches('.brand,:disabled,[aria-disabled="true"]') || typeof button.animate !== 'function') return
    current.get(button)?.cancel()
    const style = getComputedStyle(button)
    const tone = style.getPropertyValue('--click-glow').trim() || style.getPropertyValue('--hue').trim() || '#aa8cff'
    const base = style.boxShadow === 'none' ? '' : style.boxShadow + ', '
    const glow = (spread, blur, opacity, line) => base
      + '0 0 '+blur+'px '+spread+'px color-mix(in srgb, '+tone+' '+opacity+'%, transparent), '
      + 'inset 0 0 0 1px color-mix(in srgb, '+tone+' '+line+'%, transparent)'
    // Preserve the normal shadow and use a soft double pulse fading to zero.
    const rim = button.querySelector?.('.regalia')
    const halo = button.querySelector?.('.plate-halo')
    const animation = rim && halo ? halo.animate([
      { offset: 0 },
      { opacity: .95, offset: .19 },
      { opacity: .42, offset: .43 },
      { opacity: .8, offset: .61 },
      { offset: 1 },
    ], { duration: 680, easing: 'ease-out' }) : rim ? rim.animate([
      { offset: 0 },
      { filter: 'brightness(1.7)', offset: .19 },
      { filter: 'brightness(1.1)', offset: .43 },
      { filter: 'brightness(1.4)', offset: .61 },
      { offset: 1 },
    ], { duration: 680, easing: 'ease-out' }) : button.animate([
      {boxShadow:glow(0,0,0,0), offset:0},
      {boxShadow:glow(2,14,68,85), offset:.19},
      {boxShadow:glow(3,19,24,32), offset:.43},
      {boxShadow:glow(1,12,39,52), offset:.61},
      {boxShadow:glow(0,24,0,0), offset:1}
    ], {duration:680,easing:'ease-out'})
    current.set(button, animation)
    const release = () => {if(current.get(button) === animation) current.delete(button)}
    animation.finished.then(release,release)
  }
  function stop() {
    for(const animation of current.values()) animation.cancel()
    current.clear()
  }
  document.addEventListener('click',click,true)
  reduce.addEventListener?.('change',stop)
  return () => {
    document.removeEventListener('click',click,true)
    reduce.removeEventListener?.('change',stop)
    stop()
  }
}
