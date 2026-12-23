import React, { useId } from 'react'
import { Eye, Zap, Triangle, Diamond, Eclipse, Scan, Shield, Crosshair } from 'lucide-react'

const marks = { shadow: Diamond, speed: Zap, machine: Triangle, intel: Eye, standard: Diamond }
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
  standard: 'M2 85V33L33 2H94L76 9H35L9 36V68Z',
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
