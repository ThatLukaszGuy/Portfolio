import { createGrowth, createLife, type Simulation } from './screenSims'

// The pictures of the alley's two monitors, kept in one place for the whole site. The monitor
// in the alley, the picture that takes over when you go into it, and the hero of the page
// behind it all show the same one, so the picture simply carries on from one to the next.
// A picture moves only while somebody shows it, and then once a frame, however many show it.

export type Kind = 'life' | 'growth'

// the grids of the two monitors
export const SCREEN_GRID: Record<Kind, [number, number]> = { life: [48, 24], growth: [72, 36] }

// The growth starts from a few dots and takes a while to spread. Whoever wants it there at
// once asks for a head start: its first steps, this many at most, are run in a hurry.
const HEAD_START = 1200
const HURRY_A_FRAME = 150

export type Screen = {
  kind: Kind
  cols: number
  rows: number
  // what the simulation painted last: cols x rows, four numbers a cell (screenSims.ts says what they mean)
  pixels: Uint8Array
  // goes up by one with every new picture
  picture: number
}
type Kept = Screen & { simulation: Simulation, steps: number, hurry: number, watchers: Set<() => void> }

const make = (kind: Kind, cols: number, rows: number): Kept => {
  const simulation = kind === 'life' ? createLife(cols, rows) : createGrowth(cols, rows)
  const pixels = new Uint8Array(cols * rows * 4)
  simulation.paint(pixels)
  return { kind, cols, rows, pixels, picture: 0, simulation, steps: 0, hurry: 0, watchers: new Set() }
}

const monitors: Partial<Record<Kind, Kept>> = {}
const showing = new Set<Kept>()
let frameId = 0
let before = 0

// one frame of every picture that is being shown
const pump = (now: number) => {
  frameId = requestAnimationFrame(pump)
  const seconds = Math.min((now - before) / 1000, 0.1)
  before = now
  showing.forEach((kept) => {
    let moved = kept.simulation.advance(seconds)
    kept.steps++
    if (kept.hurry > 0) {
      const steps = Math.min(kept.hurry, HURRY_A_FRAME)
      for (let n = 0; n < steps; n++) kept.simulation.advance(0)
      kept.hurry -= steps
      kept.steps += steps
      moved = true
    }
    if (!moved) return
    kept.simulation.paint(kept.pixels)
    kept.picture++
    kept.watchers.forEach((tell) => tell())
  })
}

// the picture of a monitor, the one everybody shares
export const screenOf = (kind: Kind): Screen => (monitors[kind] ??= make(kind, ...SCREEN_GRID[kind]))

// Shows a picture, which keeps it moving. onPicture is called after every new picture; with
// headStart the growth is hurried along if it has only just begun. Returns what to call when
// done showing it.
export const showScreen = (screen: Screen, onPicture?: () => void, headStart?: boolean) => {
  const kept = screen as Kept
  const tell = onPicture ? () => onPicture() : () => {}
  kept.watchers.add(tell)
  if (headStart && kept.kind === 'growth' && kept.steps < HEAD_START) kept.hurry = HEAD_START - kept.steps
  showing.add(kept)
  if (!frameId) {
    before = performance.now()
    frameId = requestAnimationFrame(pump)
  }
  return () => {
    kept.watchers.delete(tell)
    if (kept.watchers.size === 0) showing.delete(kept)
    if (showing.size === 0) {
      cancelAnimationFrame(frameId)
      frameId = 0
    }
  }
}

// Makes a picture worth looking at without setting it moving, for people who ask for less
// motion: the growth gets its head start in one go.
export const settleScreen = (screen: Screen) => {
  const kept = screen as Kept
  if (kept.kind !== 'growth' || kept.steps >= HEAD_START) return
  for (; kept.steps < HEAD_START; kept.steps++) kept.simulation.advance(0)
  kept.simulation.paint(kept.pixels)
  kept.picture++
}
