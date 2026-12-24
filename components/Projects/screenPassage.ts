import type { MouseEvent } from 'react'
import { type Kind } from './sceneparts/sharedScreens'

// Going through one of the alley's monitors, in either direction.
//   in   The alley's camera glides up to the screen (Scene.tsx) while the screen's own picture
//        comes up over everything (Layout/ScreenVeil.tsx) and stays there while the page behind
//        the monitor is fetched. That page's hero says when it is there and drawn, and the
//        picture lets go.
//   out  The picture comes up over the page, the alley is fetched and starts with its camera
//        in front of that screen, and draws back while the picture lets go.
// This file is what those parts share: what is under way, and how much of the picture shows.

// the alley's own address
export const ALLEY = '/projects'
// the pages that lie behind the alley's monitors, and which monitor each one is behind
export const SCREEN_OF: { [page: string]: Kind } = { '/projects/all': 'life', '/projects/research': 'growth' }

export type Passage = {
  kind: Kind,
  way: 'in' | 'out',
  // the page it starts on and the page it ends on
  from: string, to: string,
  // in: the page behind the monitor is there and has drawn its picture
  arrived: boolean,
  // out: the browser is already on its way back to the alley (its back button), so there is
  // nothing to cover first and nothing to ask for
  popped?: boolean,
}
// A link elsewhere on the site to a page behind a monitor can lead there through the alley: it
// goes to the alley and leaves a wish, and the alley, once it stands, goes into that monitor by
// itself, as if it had been clicked. "reached": the alley has been seen since the wish was made.
export type Wish = { kind: Kind, to: string, from: string, reached: boolean }

let passage: Passage | null = null
let wish: Wish | null = null
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((listener) => listener())

// for useSyncExternalStore
export const onPassage = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
export const getPassage = () => passage
export const getWish = () => wish
export const nothing = () => null

// in: the alley says which monitor and where it leads; the page behind it says when it is there
export const enterScreen = (kind: Kind, to: string) => {
  passage = { kind, way: 'in', from: ALLEY, to, arrived: false }
  tell()
}
export const arriveInScreen = (kind: Kind) => {
  if (!passage || passage.way !== 'in' || passage.kind !== kind || passage.arrived) return
  passage = { ...passage, arrived: true }
  tell()
}
// out: the page behind a monitor says so. Answers whether it has begun (it does not while
// another passage is still under way).
export const exitScreen = (kind: Kind, from: string, popped = false) => {
  if (passage) return false
  passage = { kind, way: 'out', from, to: ALLEY, arrived: false, popped }
  tell()
  return true
}
// A plain click on a link to the alley, on a page behind a monitor ("Back" on its hero, "Projects"
// in the nav): out through the screen instead of the link's plain change of page. Any other kind
// of click, and people who ask for less motion, get the alley the way a link gives it.
export const leaveThroughScreen = (event: MouseEvent, from: string, kind: Kind | undefined = SCREEN_OF[from]) => {
  if (!kind || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (exitScreen(kind, from)) event.preventDefault()
}
// over, whichever way it went and however it ended
export const endPassage = () => {
  if (!passage) return
  passage = null
  tell()
}

export const wishFor = (kind: Kind, to: string, from: string) => {
  wish = { kind, to, from, reached: false }
  tell()
}
export const dropWish = () => {
  if (!wish) return
  wish = null
  tell()
}
// A wish holds on the page it was made on and then in the alley. The layout says where one is
// (ScreenVeil.tsx); anywhere else, or back on the first page, it is over.
export const wishSees = (pathname: string) => {
  if (!wish) return
  if (pathname === ALLEY) {
    if (wish.reached) return
    wish = { ...wish, reached: true }
  } else {
    if (!wish.reached && pathname === wish.from) return
    wish = null
  }
  tell()
}

// How far the picture has come up over the view, from 0 (not at all) to 1 (it is all there is),
// and how large the screen looks by now, as a share of the size it will end up with. The alley
// says so as its camera moves, so that the two cannot drift apart; the veil listens, shows
// that much of the picture and shrinks it to that size, so that it lies exactly on the screen.
let amountListener: ((amount: number, size: number) => void) | null = null
export const setVeilAmount = (amount: number, size: number) => amountListener?.(amount, size)
export const onVeilAmount = (listener: ((amount: number, size: number) => void) | null) => { amountListener = listener }
