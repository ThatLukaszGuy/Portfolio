"use client"
import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ETH_URL, HOME_INTRO } from '../../const'
import { ALLEY, wishFor } from '../Projects/screenPassage'
import { type Kind } from '../Projects/sceneparts/sharedScreens'
import s from './Landing.module.css'

// The small pieces of home: the phrases of its texts that are links, the caret, the lines at
// the bottom left of the scene, and the two edges of the part below.

// The phrases of home's texts that are links, where each leads, and the line that picks
// it out: dashed pink or solid blue, the two underlines of the old home. A phrase that does
// not occur in a text is simply not marked there. "through": the page lies behind that monitor
// of the alley, and the link goes there the way a visitor would: to the alley first, which
// then goes into the monitor by itself (Projects/screenPassage.ts).
const MARKS: { phrase: string, line: 'pink' | 'blue', href: string, through?: Kind }[] = [
  { phrase: 'ETH Zürich', line: 'pink', href: ETH_URL },
  { phrase: 'machine learning', line: 'pink', href: '/projects/research', through: 'growth' },
  { phrase: 'graphics, 3D and simulations', line: 'blue', href: '/projects/all', through: 'life' },
  { phrase: 'current projects', line: 'pink', href: '/projects' },
  { phrase: 'look here', line: 'pink', href: '/projects/this-site' },
]

// a text with those phrases as links
export const Marked = ({ text }: { text: string }) => {
  const router = useRouter()
  // A plain click on a link that goes through the alley: leave the wish and go to the alley.
  // (Any other kind of click, and people who ask for less motion, get the page itself.)
  const throughAlley = (event: React.MouseEvent, kind: Kind, to: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    event.preventDefault()
    wishFor(kind, to, window.location.pathname)
    router.push(ALLEY)
  }
  const pieces: React.ReactNode[] = []
  let rest = text
  while (rest) {
    // the phrase that comes first in what is left
    const next = MARKS.map((mark) => ({ ...mark, at: rest.indexOf(mark.phrase) })).filter((found) => found.at >= 0).sort((a, b) => a.at - b.at)[0]
    if (!next) break
    const { through } = next
    const className = `${s.mark} ${next.line === 'pink' ? s.markPink : s.markBlue}`
    pieces.push(
      rest.slice(0, next.at),
      // a page of this site, or another site, which opens beside this one
      next.href.startsWith('/')
        ? <Link key={pieces.length} href={next.href} className={className} onClick={through ? (event) => throughAlley(event, through, next.href) : undefined}>{next.phrase}</Link>
        : <a key={pieces.length} href={next.href} target='_blank' rel='noreferrer' className={className}>{next.phrase}</a>,
    )
    rest = rest.slice(next.at + next.phrase.length)
  }

  return <>{pieces}{rest}</>
}

// the blinking block at the end of a text, as if it were still being typed
export const Caret = () => <span className={s.caret} aria-hidden />

// The lines at the bottom left of the scene: HOME_INTRO from const.ts, one line for each line
// break in it, with a caret after the last.
export const IntroLines = () => (
  <>
    {HOME_INTRO.split('\n').map((line, i, lines) => (
      <span key={i} className={s.line}>
        <Marked text={line} />
        {i === lines.length - 1 ? <Caret /> : null}
      </span>
    ))}
  </>
)

// The edge of the part that comes up over the pinned scene: the wave of the old home, but
// filled below the line instead of above it, so the scene shows over it.
export const WaveUp = () => (
  <svg className={s.waveUp} viewBox='0 0 1200 120' preserveAspectRatio='none' aria-hidden>
    <path d='M0,27.35A600.21,600.21,0,0,0,321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0Z' />
  </svg>
)

// the slanted edge at the top of the contact section
export const Slant = ({ styles }: { styles: { [name: string]: string } }) => (
  <div className={styles.csd}>
    <svg data-name="Layer 1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none">
      <path d="M1200 120L0 16.48 0 0 1200 0 1200 120z" className={styles.sf}></path>
    </svg>
  </div>
)
