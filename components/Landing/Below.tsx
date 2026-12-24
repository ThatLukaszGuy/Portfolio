"use client"
import React, { createContext, useContext, useEffect, useRef } from 'react'
import { motion, motionValue, useTransform, type MotionValue } from 'framer-motion'
import { EMAIL, GITHUB_URL, HANDLE, HOME_ABOUT, HOME_AIMS, HOME_OUTRO, HOME_REMARK, HOME_SO_FAR, LINKEDIN_URL } from '../../const'
import tech from '../TechStack/Tech.module.css'
import s from './Landing.module.css'
import b from './Below.module.css'
import { Caret, Marked, Slant, WaveUp } from './parts'

// The part of home below the scene. First the flood: two coloured waves sweep up over
// the scene. Then, with the old wave as its edge, the field with the sound wave of the old
// about section (its bars move with the scrolling, never by themselves), and in front of it a
// dark textbox with two corners cut off and a thin line round it. In it: a greeting and the
// texts about the owner (they are in const.ts) under headings in the manner of the old tech
// stack boxes. Then, behind the old slanted edge, the contacts in a second such textbox on a
// plain ground, and a closing remark.

// the three texts of the textbox, each under its own heading
const sections = [
  { label: 'About me', text: HOME_ABOUT },
  { label: 'What I want to do', text: HOME_AIMS },
  { label: 'Till now', text: HOME_SO_FAR },
]

// no CV on purpose: it is sent by hand, not linked
const contacts = [
  { what: 'Mail', label: EMAIL, href: `mailto:${EMAIL}`, external: false },
  { what: 'GitHub', label: '@' + HANDLE, href: GITHUB_URL, external: true },
  { what: 'LinkedIn', label: decodeURIComponent(LINKEDIN_URL).split('/').filter(Boolean).pop(), href: LINKEDIN_URL, external: true },
]

// the sound wave of the old about section, exactly as drawn in About.module.css (x, top,
// bottom, colour)
const BARS: [number, number, number, string][] = [
  [335, 214.5, 345.5, '#0c8cbf'], [390, 258.64, 301.36, '#0c8cbf'], [445, 224.6, 335.39, '#b00c3f'],
  [500, 219.35, 340.65, '#0c8cbf'], [555, 138.85, 421.15, '#0c8cbf'], [610, 205.53, 354.47, '#b00c3f'],
  [665, 214.32, 345.68, '#b00c3f'], [720, 191.97, 368.02, '#b00c3f'], [775, 257.02, 302.98, '#b00c3f'],
  [830, 157.12, 402.88, '#0c8cbf'], [885, 173.54, 386.46, '#0c8cbf'], [940, 216.82, 343.18, '#0c8cbf'],
  [995, 179.67, 380.33, '#b00c3f'], [1050, 213.39, 346.61, '#b00c3f'], [1105, 180.78, 379.22, '#0c8cbf'],
]

// how much longer the bars are than in the old picture
const TALL = 1.45

// each bar at rest: where it stands, its middle, half its length, its colour
const RESTING = BARS.map(([x, top, bottom, colour]) => ({ x, middle: (top + bottom) / 2, half: (bottom - top) / 2 * TALL, colour }))

// The sound wave moves with the page and never by itself: its shape depends only on how far
// the page is scrolled. SWAY: how much a bar may grow or shrink (0.1 = by a tenth of its
// length). SWAY_EVERY: how many pixels of scrolling take a bar through one whole swing.
const SWAY = 0.1
const SWAY_EVERY = 880

const Bars = () => {
  const svg = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const element = svg.current
    // (people who ask for less motion get the wave standing still)
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lines = Array.from(element.querySelectorAll('line'))
    let frameId = 0

    const draw = () => {
      frameId = 0
      const box = element.getBoundingClientRect()
      if (box.bottom < 0 || box.top > window.innerHeight) return
      const turn = window.scrollY / SWAY_EVERY * 6.28
      for (let i = 0; i < lines.length; i++) {
        const { middle, half } = RESTING[i]
        const stretch = 1 + SWAY * Math.sin(turn + i * 0.9)
        lines[i].setAttribute('y1', (middle - half * stretch).toFixed(1))
        lines[i].setAttribute('y2', (middle + half * stretch).toFixed(1))
      }
    }

    // at most once a frame, however many scroll events arrive
    const onScroll = () => { if (!frameId) frameId = requestAnimationFrame(draw) }

    draw()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frameId) }
  }, [])

  return (
    <svg ref={svg} className={b.bars} viewBox='0 0 1440 560' preserveAspectRatio='xMidYMid slice' aria-hidden>
      {RESTING.map(({ x, middle, half, colour }) => (
        <line key={x} x1={x} x2={x} y1={middle - half} y2={middle + half} stroke={colour} strokeWidth={41.25} strokeLinecap='round' />
      ))}
    </svg>
  )
}

// how far the page has been scrolled through the pinned stretch of the scene above (0 to 1);
// the part below starts to come up at 0.6 and has covered the scene at 1
const StageProgress = createContext<MotionValue<number>>(motionValue(0))

// one crest after the other, the same at both ends, so it can be drawn as wide as needed
const CRESTS = 'M0,60 C200,-10 400,130 600,60 C800,-10 1000,130 1200,60 C1400,-10 1600,130 1800,60 C2000,-10 2200,130 2400,60 V120 H0 Z'

// The flood: before the grey part comes up, a blue wave and after it a pink one sweep up over
// the scene, each also sliding sideways, the blue one to the left and the pink one to the
// right. They are moved by the scrolling alone: scrolling back up takes them down again.
// The blue one only shows once the scene has finished its own changes (at 0.58), so there is
// a stretch where the scene is seen alone; then it covers the scene quickly, the pink one
// follows over it, and the grey part covers both.
// The numbers: at which scroll position (see StageProgress) each wave is how far ahead of the
// grey edge. Both end far enough ahead to be off the top of the screen.
const Flood = () => {
  const progress = useContext(StageProgress)
  const blueY = useTransform(progress, [0, 0.53, 0.58, 0.68, 1], ['0vh', '0vh', '-8vh', '-105vh', '-170vh'])
  const blueX = useTransform(progress, [0, 0.55, 1], ['0vw', '0vw', '-60vw'])
  const pinkY = useTransform(progress, [0, 0.6, 0.66, 0.78, 1], ['0vh', '0vh', '-12vh', '-75vh', '-120vh'])
  const pinkX = useTransform(progress, [0, 0.55, 1], ['-70vw', '-70vw', '-10vw'])

  return (
    <div className={b.flood} aria-hidden>
      <motion.div className={`${b.surge} ${b.surgeBlue}`} style={{ x: blueX, y: blueY }}>
        <svg viewBox='0 0 2400 120' preserveAspectRatio='none'><path d={CRESTS} /></svg>
      </motion.div>
      <motion.div className={`${b.surge} ${b.surgePink}`} style={{ x: pinkX, y: pinkY }}>
        <svg viewBox='0 0 2400 120' preserveAspectRatio='none'><path d={CRESTS} /></svg>
      </motion.div>
    </div>
  )
}

// the textbox: a dark block that hides the sound wave behind it, two of its corners cut off
const Box = ({ children, className = '' }: { children: React.ReactNode, className?: string }) => (
  <div className={`${b.box} ${className}`}>{children}</div>
)

// "progress" is how far the pinned stretch above has been scrolled through
export const Below = ({ progress }: { progress: MotionValue<number> }) => (
  <StageProgress.Provider value={progress}>
    <div className={b.root}>
      <Flood />
      <WaveUp />

      <section className={b.field}>
        <Bars />
        <div className={b.fieldBody}>
          <Box className={b.narrow}>
            {/* the greeting of the old about card, with its underline */}
            <p className={b.hi}><span>Hi !</span></p>
            {sections.map((section) => (
              <div key={section.label} className={b.block}>
                {/* a heading as the group labels of the old tech stack: the hash in its colour, white words, a hard blue shadow */}
                <h2 className={b.label}><span className={b.hash}>#</span> {section.label}</h2>
                <p className={b.para}>{section.text}</p>
              </div>
            ))}
            {/* the words "current projects" in this line are the link to the projects page (MARKS in parts.tsx) */}
            <p className={b.para}><Marked text={HOME_OUTRO} /></p>
          </Box>
        </div>
      </section>

      {/* "Contact" in the navigation jumps here (/home#contact) */}
      <section className={b.contactField} id='contact'>
        <Slant styles={tech} />
        <div className={b.contactBody}>
          <Box>
            <h2 className={`${b.small} ${b.over}`}>Contact</h2>
            {contacts.map((contact) => (
              <p key={contact.what} className={b.row}>
                <span className={b.what}>{contact.what}</span>
                <a className={`${s.mark} ${s.markPink}`} href={contact.href} target={contact.external ? '_blank' : undefined} rel={contact.external ? 'noreferrer' : undefined}>{contact.label}</a>
              </p>
            ))}
          </Box>
          <p className={b.remark}><Marked text={HOME_REMARK} /><Caret /></p>
        </div>
      </section>
    </div>
  </StageProgress.Provider>
)
