import React, { useId } from 'react'
import { Eye, Zap, Triangle, Diamond, Eclipse, Scan, Shield, Crosshair, Sparkles, Target, Feather, Waves, Users, Leaf, Radar, Bot, Network } from 'lucide-react'

const marks = { shadow: Diamond, speed: Zap, machine: Triangle, intel: Eye, standard: Diamond, cosmic: Sparkles, orbital: Target, rebirth: Feather, tide: Waves, resonance: Waves, venom: Shield, seismic: Zap, nightmare: Eye, gekko: Users, skye: Leaf, sova: Target, tejo: Radar, chamber: Crosshair, sage: Sparkles, killjoy: Bot, deadlock: Network }
export const roles = { controller: Eclipse, initiator: Scan, sentinel: Shield, duelist: Crosshair }
export function Insignia({ style }) {
  const Mark = marks[style] || Diamond
  return <Mark className="ev-mark" strokeWidth={2.5} aria-hidden />
}
const blades = {
  shadow: 'M3 88 1 43 12 35 14 25 43 1 77 2 54 7 28 23 23 35 13 44 6 59Z',
  machine: 'M2 91V32L34 2H102L86 13H40L12 42V74Z',
  speed: 'M1 87 4 35 31 2 111 1 60 8 69 11 33 14 11 47 16 42Z',
  intel: 'M2 89V35L35 2H98L81 8H38L9 38V71Z',
  cosmic: 'M3 94L7 43 23 25 32 10 54 2 105 3 70 11 42 17 26 37 15 50 10 78Z',
  orbital: 'M3 102V36L37 2H126L116 11H43L13 43V85Z M17 54V43L43 17H83L74 23H47L23 47Z',
  rebirth: 'M3 92Q3 35 32 14Q57 -1 105 2Q49 12 27 35Q14 53 9 80Z M22 38Q60 5 88 16Q65 33 33 30Z',
  tide: 'M2 101Q2 43 27 19Q49 -4 104 3Q64 9 46 21Q19 40 14 69L8 92Z M15 50Q47 15 90 15Q52 25 37 38Z',
  resonance: 'M2 95V62L10 62V44L18 44V32L30 32V18L46 18V4H105L86 13H52L37 28H28V48H19V71H10V88Z',
  venom: 'M2 96L2 52 15 34 15 22 35 4 110 4 93 12 43 12 25 32 25 46 12 60 8 85Z',
  seismic: 'M2 106L2 57 16 42 13 30 41 2H128L114 13 67 13 54 21 43 17 26 40 29 49 12 70Z',
  nightmare: 'M2 100Q6 48 24 31L15 25Q42 1 105 3Q67 13 44 31L36 24Q22 51 9 83Z',
  standard: 'M2 85V33L33 2H94L76 9H35L9 36V68Z',
  gekko: 'M2 92V38L31 8H94L78 15H36L10 41V78Z M18 68L38 48 53 53 71 34 85 40',
  skye: 'M2 92V34L34 2H102L84 10H38L10 39V75Z M18 70Q35 40 61 28Q45 55 18 70Z',
  sova: 'M2 94V34L34 2H110L92 10H38L10 39V78Z M20 58L54 24 88 58 54 92Z',
  tejo: 'M2 92V34L34 2H112L94 10H38L10 39V78Z M20 72L43 49 58 58 82 29',
  chamber: 'M2 94V34L34 2H116L98 10H38L10 39V78Z M25 67L53 24 81 67 53 91Z',
  sage: 'M2 94V34L34 2H116L98 10H38L10 39V78Z M53 10L63 37 90 47 63 57 53 84 43 57 16 47 43 37Z',
  killjoy: 'M2 94V34L34 2H116L98 10H38L10 39V78Z M22 22H82V72H22Z M34 34H70V60H34Z',
  deadlock: 'M2 94V34L34 2H116L98 10H38L10 39V78Z M20 20L86 86 M86 20L20 86 M53 8V98 M8 53H98',
}

const accents = {
  resonance: 'M25 42H30V25H35V47H40V17H45V37H50V23H55V42H60V29H65V42Z M73 10H78V24H73Z M84 10H89V19H84Z',
  venom: 'M23 39L34 20H56L67 39 56 58H34Z M30 39L38 25H52L60 39 52 53H38Z M75 16L84 8 93 16 84 24Z',
  seismic: 'M16 63L31 34 41 39 56 14 67 14 49 48 39 43 25 67Z M77 10H103L94 18H73Z',
  nightmare: 'M22 35Q45 13 69 35Q45 58 22 35Z M40 35A5 10 0 1 0 50 35A5 10 0 1 0 40 35Z M74 18L101 8 84 24Z',
  cosmic: 'M49 13L54 24 65 29 54 34 49 45 44 34 33 29 44 24Z M93 11L98 20 107 25 98 30 93 39 88 30 79 25 88 20Z',
  orbital: 'M19 54L39 34H58L36 56H26L19 64Z M68 18H79L69 28H58Z M85 18H96L86 28H75Z',
  rebirth: 'M40 23Q12 -3 25 26Q28 39 40 31Q26 57 43 43Q47 38 40 29Q57 54 68 39Q68 30 46 28Q76 8 56 10Q47 11 40 23Z',
  tide: 'M19 57Q31 26 60 22Q47 38 66 40Q85 38 96 24Q89 56 60 54Q40 51 35 43Q25 50 19 57Z',
  gekko: 'M20 40Q25 20 43 23Q57 25 54 40Q48 54 34 50Q22 48 20 40Z M64 17Q76 7 87 18Q93 30 80 37Q65 34 64 17Z',
  skye: 'M15 48Q38 12 70 17Q49 30 40 53Q26 64 15 48Z M45 56Q69 34 96 40Q73 48 60 69Z',
  sova: 'M20 40L46 14 72 40 46 66Z M46 14V66 M20 40H72',
  tejo: 'M18 45H39V24H60V45H83V66H60V87H39V66H18Z',
  chamber: 'M53 12L59 30 77 36 59 42 53 60 47 42 29 36 47 30Z M80 65L86 80 101 86 86 92 80 107 74 92 59 86 74 80Z',
  sage: 'M53 8L61 34 87 47 61 60 53 88 43 60 17 47 43 34Z M92 72L97 85 110 91 97 97 92 110 86 97 73 91 86 85Z',
  killjoy: 'M18 22H80V80H18Z M30 34H68V68H30Z M49 10V22 M49 80V94 M6 51H18 M80 51H94',
  deadlock: 'M53 8L64 34 90 45 64 56 53 84 42 56 16 45 42 34Z M15 85L85 15 M85 85L15 15',
}
export function Frame({ stage, style, bottom = false }) {
  const prefix = useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <div className="ev-frame" aria-hidden="true">
      <i className="ev-rim" />
      {['tl', 'tr', 'bl', 'br'].map((pos) => {
        const id = prefix + pos
        return (
          <svg key={pos} className={'ev-corner ev-' + pos} viewBox="0 0 196 108" fill="none">
            <defs>
              <linearGradient id={id} x2=".82" y2=".47">
                {[
                  '#192642',
                  'var(--ice)',
                  '#ffffff',
                  'var(--lit)',
                  '#263358',
                  'var(--ice)',
                  '#fff',
                  'var(--lit)',
                ].map((col, i) => (
                  <stop key={i} offset={i / 7} stopColor={col} />
                ))}
              </linearGradient>
            </defs>
            <path stroke="var(--ice)" d="M3 80V34L34 3H114" opacity=".8" />
            {stage >= 1 && <path d="M2 68V33L33 2H75L68 6H35L6 35V61Z" fill={'url(#' + id + ')'} />}
            {stage >= 2 && <path stroke="var(--lit)" strokeWidth="2" d="M8 87V41L41 8H90L97 2H167" />}
            {stage >= 3 && (
              <path
                d={blades[style] || blades.standard}
                fill={'url(#' + id + ')'}
                stroke="var(--ice)"
                strokeWidth=".8"
              />
            )}
            {stage >= 3 && accents[style] && (
              <path className="ev-agent-accent" d={accents[style]} fill="var(--trim)" stroke="var(--ice)" strokeWidth=".65" />
            )}
            {stage >= 4 && <path d="M5 57V34L35 5H72L52 7 27 19 10 38Z" fill="#121c3b" stroke="var(--ice)" />}
            {stage >= 5 && (
              <path
                d="M3 107 3 82 13 64 12 45 45 12 81 9 91 2 154 1 134 6 94 6 83 11 50 15 15 47 14 70Z"
                fill={'url(#' + id + ')'}
              />
            )}
            {stage >= 6 && (
              <path
                d="M13 68 19 43 47 16 88 11 72 16 48 19 21 45Z M92 9 100 2H150L142 6H107Z"
                fill="var(--trim)"
                className="ev-hot"
              />
            )}
            {stage >= 7 && (
              <path
                d="M8 36 36 8 58 7 28 26 12 53Z M148 3H192L168 6H142Z"
                fill={'url(#' + id + ')'}
                stroke="var(--ice)"
              />
            )}
            {stage === 8 && (
              <g className="ev-hot" fill="var(--trim)" stroke="white" strokeWidth=".6">
                <path d="M11 40 20 20 40 10 28 26Z M55 14 76 2H85L71 13Z M117 2H133L127 6H110Z" />
              </g>
            )}
          </svg>
        )
      })}
      {stage >= 6 && accents[style] && <i className="ev-frame-travel" />}
      {stage >= 4 && (
        <div className={'ev-crest ' + (bottom ? 'ev-foot' : '')}>
          <svg viewBox="0 0 260 65" fill="none">
            <path
              d="M0 5H80L98 13 130 44 162 13 180 5H260L180 8 158 24 130 53 102 24 80 8Z"
              fill="var(--lit)"
              stroke="var(--ice)"
            />
            {stage >= 6 && (
              <path d="M22 4H68L91 17 70 11H45Z M238 4H192L169 17 190 11H215Z" fill="var(--trim)" />
            )}
            {stage >= 7 && (
              <path d="M68 4 111 31 130 50 149 31 192 4 158 31 130 59 102 31Z" fill="var(--ice)" />
            )}
            {stage === 8 && (
              <path
                d="M3 6H58L88 20 60 11H25Z M257 6H202L172 20 200 11H235Z"
                fill="var(--trim)"
                className="ev-hot"
              />
            )}
          </svg>
          <b>
            <Insignia style={style} />
          </b>
        </div>
      )}
    </div>
  )
}

export function Badge({ stage, style }) {
  return (
    <div className="ev-badge">
      <svg viewBox="0 0 180 196" fill="none" aria-hidden>
        <path d="M90 10 148 34 170 91 154 151 90 184 26 151 10 91 32 34Z" stroke="var(--ice)" opacity=".55" />
        {stage >= 1 && <circle cx="90" cy="96" r="79" stroke="var(--lit)" strokeDasharray="38 4 3 4" />}
        {stage >= 2 &&
          Array.from({ length: 8 }, (_, n) => (
            <path
              key={n}
              d="M70 18 90 9 110 18"
              transform={'rotate(' + n * 45 + ' 90 96)'}
              strokeWidth="3"
              stroke={stage > n ? 'var(--lit)' : '#526185'}
            />
          ))}
        {stage >= 3 && (
          <path
            d="M2 96 14 83 9 96 14 109Z M178 96 166 83 171 96 166 109Z M78 16 90 1 102 16 90 31Z M80 177 90 190 100 177 90 170Z"
            stroke="var(--ice)"
            fill="var(--lit)"
          />
        )}
        {stage >= 5 && (
          <path
            d="M10 73 32 27 68 14 35 34Z M170 73 148 27 112 14 145 34Z M29 152 71 172 90 194 109 172 151 152 110 179 90 195 70 179Z"
            fill="var(--trim)"
            stroke="var(--ice)"
          />
        )}
        {stage >= 4 && accents[style] && <g className="ev-badge-detail" stroke="var(--trim)" fill="none">
          {style === 'killjoy' && <g><path d='M28 28H72V72H28Z M38 38H62V62H38Z M50 10V28 M50 72V90 M10 50H28 M72 50H90Z' /><circle cx='50' cy='50' r='8' /></g>}
          {style === 'deadlock' && <g><path d='M50 10V90 M10 50H90 M22 22L78 78 M78 22L22 78' /><circle cx='50' cy='50' r='18' /><circle cx='50' cy='50' r='5' /></g>}
          {style === 'sage' && <g><path d='M90 18L99 45 126 55 99 65 90 92 81 65 54 55 81 45Z M35 112L42 132 62 139 42 146 35 166 28 146 8 139 28 132Z' /><path d='M145 112L150 126 164 132 150 138 145 152 140 138 126 132 140 126Z' /></g>}
          {style === 'cosmic' && <ellipse cx="90" cy="96" rx="85" ry="66" transform="rotate(-35 90 96)" strokeDasharray="22 10 2 8" />}
          {style === 'orbital' && <path d="M56 19H124 M17 59V78M163 59V78 M17 119V133 M163 119V133 M56 173H124" strokeWidth="2" />}
          {style === 'rebirth' && <path d="M25 67Q0 24 52 34Q31 40 25 67 M155 67Q180 24 128 34Q149 40 155 67 M37 147Q54 172 72 163 M143 147Q126 172 108 163" />}
          {style === 'resonance' && <path d="M12 95H22L28 80 36 109 44 77 52 96H65 M115 96H127L135 77 143 109 151 80 159 96H170" strokeWidth="2" />}
          {style === 'venom' && <path d="M20 53L40 42 60 53V76L40 87 20 76Z M120 116L140 105 160 116V139L140 150 120 139Z" />}
          {style === 'seismic' && <path d="M16 55L33 71 24 85 43 97 25 118 M163 55L146 71 155 85 136 97 154 118" strokeWidth="2" />}
          {style === 'nightmare' && <path d="M16 52Q37 27 58 52Q37 77 16 52Z M122 140Q143 115 164 140Q143 165 122 140Z M37 43V61 M143 131V149" />}
          {style === 'tide' && <path d="M12 93Q29 68 39 91T69 91 M111 101Q127 76 139 99T168 99" />}
        </g>}
        {stage >= 7 && <circle cx="90" cy="96" r="74" stroke="var(--trim)" strokeDasharray="1 5" />}
        {stage === 8 && (
          <path
            d="M90 4 98 15 90 26 82 15Z M0 96 9 89 17 96 9 103Z M180 96 171 89 163 96 171 103Z"
            className="ev-hot"
            fill="var(--trim)"
            stroke="white"
          />
        )}
      </svg>
      <strong>{String(stage).padStart(2, '0')}</strong>
      <span>УР. МАСТЕРСТВА</span>
    </div>
  )
}
