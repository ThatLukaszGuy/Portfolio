"use client"
import React, { useEffect, useRef } from 'react'
import { SCREEN_GRID, screenOf, settleScreen, showScreen, type Kind, type Screen } from './sceneparts/sharedScreens'
import s from './SimCanvas.module.css'

// The picture of one of the alley's monitors, drawn flat on plain 2D canvases, in the colours
// the monitor has when you stand right in front of it. Nothing in here needs the 3D library.
//   life    every cell is one square; behind the squares lies the same picture once more,
//           one pixel a cell and blurred by the browser: the glow of a screen
//   growth  soft bodies with a paler core and the faint lines of a screen, as on the monitor:
//           a small picture, a few pixels a cell, that the browser enlarges smoothly
//
// The picture is the monitor's own (sceneparts/sharedScreens.ts), so it carries on from where
// the monitor left it. It only moves while it can be seen, and a new picture is drawn only
// when the simulation has moved. People who ask for less motion get one still picture.

// "#rrggbb" as three numbers
const parts = (colour: string) => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16))
// 0 below 0, 1 above 1, and a soft step in between
const soft = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

// life: the colour of a cell by how lit it is (0 is off and is not drawn):
// a cell that died a moment ago, a living cell, a cell that was just born
const CELLS = ['', '#1a1244', '#4b8694', '#a299b4']
// how lit a cell is. The simulation paints red for alive, green for the fading trail of a cell
// that died, blue for just born (sceneparts/screenSims.ts).
const cellLevel = (pixels: Uint8Array, i: number) => pixels[i * 4] ? (pixels[i * 4 + 2] ? 3 : 2) : pixels[i * 4 + 1] > 120 ? 1 : 0

// growth: the colour of a body and of its core, and how many pixels a cell the small picture has each way
const BODY = [125, 21, 81]
const CORE = [163, 93, 130]
const FINE = 3

// The colour for every amount there can be (0 to 255), once for each of the FINE rows a cell
// has in the small picture: a row carries the faint lines of a screen, one line to a row of
// cells, so the rows differ a little in brightness. Opaque where there is a body, clear where
// there is none.
const SHADES = Array.from({ length: FINE }, (_, row) => {
  const lines = 0.92 + 0.08 * Math.sin((row + 0.5) / FINE * 6.2831853)
  const shades = new Uint8ClampedArray(256 * 4)
  for (let level = 0; level < 256; level++) {
    const amount = level / 255
    const body = soft((amount - 0.22) / 0.28), core = soft((amount - 0.6) / 0.35)
    for (let part = 0; part < 3; part++) shades[level * 4 + part] = (BODY[part] + (CORE[part] - BODY[part]) * core) * lines
    shades[level * 4 + 3] = body * 255
  }
  return shades
})

// where the grid lies on the canvas, in CSS pixels
type Grid = { cols: number, rows: number, cellW: number, cellH: number, left: number, top: number, width: number, height: number }

export const SimCanvas = ({ kind, onDrawn, className = '' }: {
  kind: Kind,
  // is told when the first picture is on the canvas (pass a function that stays the same between renders)
  onDrawn?: () => void,
  className?: string,
}) => {
  const squares = useRef<HTMLCanvasElement>(null)
  const small = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = squares.current, tiny = small.current
    if (!element || !tiny) return
    const context = element.getContext('2d'), tinyContext = tiny.getContext('2d')
    if (!context || !tinyContext) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lights = CELLS.map((colour) => colour ? parts(colour) : [0, 0, 0])
    // the small picture has one pixel a cell for life (its glow) and FINE each way for the growth
    const fine = kind === 'growth' ? FINE : 1

    let screen: Screen | null = null
    let done: (() => void) | null = null
    // life: what each cell shows at the moment, so that only cells that changed are drawn again
    let shown = new Uint8Array(0)
    let tinyPicture: ImageData | null = null
    let grid: Grid | null = null
    let ratio = 1
    let onScreen = true
    let told = false

    // one square of the grid on the large canvas: emptied, then filled if a colour is given
    const square = (col: number, row: number, colour: string | null) => {
      if (!grid) return
      const { cellW, cellH, left, top } = grid
      const x0 = Math.round((left + col * cellW) * ratio), x1 = Math.round((left + (col + 1) * cellW) * ratio)
      const y0 = Math.round((top + row * cellH) * ratio), y1 = Math.round((top + (row + 1) * cellH) * ratio)
      if (x1 <= 0 || x0 >= element.width || y1 <= 0 || y0 >= element.height) return
      const gap = Math.max(1, Math.round(cellW * ratio * 0.12))
      context.clearRect(x0, y0, x1 - x0, y1 - y0)
      if (!colour) return
      context.fillStyle = colour
      context.fillRect(x0 + gap, y0 + gap, x1 - x0 - gap * 2, y1 - y0 - gap * 2)
    }

    // life: the squares that changed, and the same in the small picture. (On the monitor the
    // simulation's first row is the lowest one, so it is the lowest here too.)
    const drawLife = (pixels: Uint8Array, light: Uint8ClampedArray, cols: number, rows: number) => {
      for (let row = 0; row < rows; row++) {
        const from = (rows - 1 - row) * cols
        for (let col = 0; col < cols; col++) {
          const i = row * cols + col
          const lit = cellLevel(pixels, from + col)
          if (lit === shown[i]) continue
          shown[i] = lit
          light[i * 4] = lights[lit][0]
          light[i * 4 + 1] = lights[lit][1]
          light[i * 4 + 2] = lights[lit][2]
          light[i * 4 + 3] = lit ? 255 : 0
          square(col, row, lit ? CELLS[lit] : null)
        }
      }
    }

    // growth: the part of the small picture that can be seen. Every one of its pixels lies
    // between four cells and takes their amounts in proportion (the grid closes on itself, and
    // its first row is the lowest one, both as on the monitor); the colour for an amount is
    // looked up in the table above.
    const drawGrowth = (pixels: Uint8Array, light: Uint8ClampedArray, cols: number, rows: number) => {
      if (!grid) return
      const wide = cols * FINE
      // what of the grid lies on the canvas, in pixels of the small picture, and one pixel more
      // each way: the browser mixes the pixel beyond the edge into the strip along the edge
      const x0 = Math.max(0, Math.floor(-grid.left / grid.cellW * FINE) - 1), x1 = Math.min(wide, Math.ceil((grid.width - grid.left) / grid.cellW * FINE) + 1)
      const y0 = Math.max(0, Math.floor(-grid.top / grid.cellH * FINE) - 1), y1 = Math.min(rows * FINE, Math.ceil((grid.height - grid.top) / grid.cellH * FINE) + 1)
      for (let y = y0; y < y1; y++) {
        const fy = (y + 0.5) / FINE - 0.5
        const upper = Math.floor(fy), down = fy - upper
        const rowA = (rows * 2 - 1 - upper) % rows * cols, rowB = (rows * 2 - 2 - upper) % rows * cols
        // (the lower part of a row of cells is the brighter one, as on the monitor)
        const shades = SHADES[FINE - 1 - y % FINE]
        for (let x = x0; x < x1; x++) {
          const at = (y * wide + x) * 4
          const fx = (x + 0.5) / FINE - 0.5
          const before = Math.floor(fx), along = fx - before
          const colA = (before + cols) % cols * 4, colB = (before + 1) % cols * 4
          const top = pixels[rowA * 4 + colA] + (pixels[rowA * 4 + colB] - pixels[rowA * 4 + colA]) * along
          const bottom = pixels[rowB * 4 + colA] + (pixels[rowB * 4 + colB] - pixels[rowB * 4 + colA]) * along
          const shade = Math.round(top + (bottom - top) * down) * 4
          light[at] = shades[shade]
          light[at + 1] = shades[shade + 1]
          light[at + 2] = shades[shade + 2]
          light[at + 3] = shades[shade + 3]
        }
      }
    }

    const draw = () => {
      if (!screen || !grid || !tinyPicture) return
      if (kind === 'growth') drawGrowth(screen.pixels, tinyPicture.data, grid.cols, grid.rows)
      else drawLife(screen.pixels, tinyPicture.data, grid.cols, grid.rows)
      tinyContext.putImageData(tinyPicture, 0, 0)
      if (!told) {
        told = true
        onDrawn?.()
      }
    }

    // the picture moves while it can be seen (a still picture never does)
    const follow = () => {
      if (done || !screen || !onScreen || calm) return
      done = showScreen(screen, draw, true)
    }
    const rest = () => {
      done?.()
      done = null
    }

    // Fits the grid to the canvas as it is now. (Its size as laid out, not as it looks: whoever
    // shows it may have it shrunk or enlarged for a moment, and that must not change the picture.)
    const layout = () => {
      const width = element.offsetWidth, height = element.offsetHeight
      const nextRatio = Math.min(window.devicePixelRatio || 1, 2)
      if (!width || !height || (grid && grid.width === width && grid.height === height && ratio === nextRatio)) return
      ratio = nextRatio
      // (the growth draws nothing on the large canvas: no need to keep a picture of that size
      // in memory for it)
      const needed = kind === 'life'
      element.width = needed ? Math.round(width * ratio) : 1
      element.height = needed ? Math.round(height * ratio) : 1

      // the monitor's grid, enlarged until it fills the canvas (what sticks out is cut off)
      const [cols, rows] = SCREEN_GRID[kind]
      const cellW = Math.max(width / cols, height / rows), cellH = cellW
      const left = (width - cols * cellW) / 2, top = (height - rows * cellH) / 2

      if (!screen) {
        screen = screenOf(kind)
        if (calm) settleScreen(screen)
        shown = new Uint8Array(cols * rows)
        tiny.width = cols * fine
        tiny.height = rows * fine
        tinyPicture = tinyContext.createImageData(cols * fine, rows * fine)
      }
      grid = { cols, rows, cellW, cellH, left, top, width, height }
      // the small picture is stretched over the grid; for life it is also blurred into a glow
      tiny.style.left = `${left}px`
      tiny.style.top = `${top}px`
      tiny.style.width = `${cols * cellW}px`
      tiny.style.height = `${rows * cellH}px`
      if (kind === 'life') tiny.style.filter = `blur(${(cellW * 0.9).toFixed(1)}px)`

      shown.fill(255)
      context.clearRect(0, 0, element.width, element.height)
      draw()
      follow()
    }

    const resized = new ResizeObserver(layout)
    resized.observe(element)
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (onScreen) follow()
      else rest()
    })
    seen.observe(element)
    layout()

    return () => {
      rest()
      resized.disconnect()
      seen.disconnect()
    }
  }, [kind, onDrawn])

  return (
    <div className={`${s.picture} ${className}`} aria-hidden>
      <canvas ref={small} className={kind === 'life' ? s.glow : s.soft} />
      <canvas ref={squares} className={s.squares} />
    </div>
  )
}
