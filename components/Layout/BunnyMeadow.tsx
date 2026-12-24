"use client"
import React, { useEffect, useRef } from 'react'
import s from './NotFound.module.css'

// The scene of the 404 page: a meadow at night drawn as pixel art, as large as the screen. Stars,
// a moon, hills, grass and a few flowers; fireflies in the site's pink and blue; and two bunnies,
// the black one and the white one, sitting face to face. They breathe and blink (their idle
// sheets), now and then one of them jumps, and a little heart goes up; a bunny that is clicked or
// tapped jumps too. Everything is drawn on a small canvas, one canvas pixel per art pixel, and
// shown enlarged with hard edges. Solid colours only. People who ask for less motion get the
// scene standing still.

// The sprite sheets: frames of 32 x 32 in a row, the bunny facing right. In each frame it fills
// columns 4 to 24 (its nose at 24) and rows 16 to 31 (its feet on the last row).
const SHEETS = { black: '/AllBunniesFree/BunnyBlack/Idle.png', white: '/AllBunniesFree/WhiteBunny/Idle.png' }
const FRAME = 32
const FRAMES = 12
const FPS = 7
const BODY = { left: 4, right: 24, top: 16, feet: 31 }
// how far apart the two noses are, in art pixels
const NOSES = 4
// the colours: the night, the greys of the site, its pink and blue (and a darker step of each)
const SKY = '#000105', HILLS = '#07080d', GROUND = '#0d0e13', EDGE = '#1c1e27', TUFT = '#2e3036'
// a thin line round the black bunny, so that it does not vanish into the night
const RIM = '#3a3d47'
const MOON = '#e3e5e8', CRATER = '#b9bcc3'
const PINK = '#b31a57', PINK_DIM = '#4a0d26', BLUE = '#0c8cbf', BLUE_DIM = '#0a3347'
const STARS = ['#2e3036', '#6f757f', '#e3e5e8']
// how high a bunny jumps (art pixels) and for how long (seconds); how long a heart rises
const JUMP = 6, JUMP_TAKES = 0.45, HEART_TAKES = 1.8
// at most this many pictures a second (the art moves in whole pixels anyway)
const DRAWS = 30
// a heart, row by row
const HEART = ['.X.X.', 'XXXXX', '.XXX.', '..X..']

// the same "random" scene every time (and after every resize)
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

type Bunny = { sheet: HTMLImageElement, x: number, facing: 1 | -1, phase: number, jumped: number, rim: boolean }
type Heart = { x: number, y: number, born: number }
type Fly = { x: number, y: number, turn: number, wobble: number, speed: number, pink: boolean, period: number, offset: number }

export const BunnyMeadow = () => {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const holder = box.current, element = canvas.current
    const context = element?.getContext('2d')
    if (!holder || !element || !context) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const random = seeded(404)
    const sheets = { black: new Image(), white: new Image() }

    // stars, flowers and fireflies are placed in shares of the screen, so a resize keeps them
    const stars = Array.from({ length: 140 }, () => ({ x: random(), y: random(), level: random() < 0.25 ? 1 : 0, period: 3 + random() * 5, offset: random() * 8 }))
    const flowers = Array.from({ length: 14 }, () => ({ x: random(), stem: 1 + Math.floor(random() * 3), pink: random() < 0.5 }))
    const pebbles = Array.from({ length: 40 }, () => ({ x: random(), y: random() }))
    const flies: Fly[] = Array.from({ length: 16 }, (_, i) => ({ x: random(), y: random(), turn: random() * 6.28, wobble: random() * 6.28, speed: 4 + random() * 5, pink: i % 2 === 0, period: 2.4 + random() * 2.6, offset: random() * 5 }))
    const hearts: Heart[] = []

    // the scene's size in art pixels, and everything that depends on it
    let scale = 1, width = 0, height = 0, ground = 0
    let hills: number[] = [], tufts: { x: number, h: number }[] = []
    const bunnies: Bunny[] = [
      { sheet: sheets.black, x: 0, facing: 1, phase: 0, jumped: -10, rim: true },
      { sheet: sheets.white, x: 0, facing: -1, phase: 5, jumped: -10, rim: false },
    ]

    const layout = () => {
      const w = holder.clientWidth, h = holder.clientHeight
      // one art pixel is this many screen pixels: the bunnies about a tenth of the screen high
      scale = Math.max(2, Math.min(6, Math.round(Math.min(w * 1.6, h) / 170)))
      width = Math.ceil(w / scale)
      height = Math.ceil(h / scale)
      element.width = width
      element.height = height
      element.style.width = `${width * scale}px`
      element.style.height = `${height * scale}px`
      ground = height - Math.max(12, Math.round(height * 0.18))
      // the hills behind: two slow waves, one pixel column at a time
      const top = ground - Math.round(height * 0.05)
      hills = Array.from({ length: width }, (_, x) => top - Math.round(height * 0.035 * (Math.sin(x * 0.045 + 1.3) + 0.6 * Math.sin(x * 0.11 + 0.4))))
      // grass: little tufts along the edge of the ground
      const grass = seeded(7)
      tufts = []
      for (let x = 0; x < width; x += 2 + Math.floor(grass() * 6)) tufts.push({ x, h: 1 + Math.floor(grass() * 3) })
      // the bunnies sit face to face, right of the words on a wide screen and in the middle on a narrow one
      // (the white one is drawn mirrored: its body fills columns 7 to 27, its nose at 7)
      const middle = Math.round(width * (w > h ? 0.64 : 0.5))
      bunnies[0].x = middle - Math.floor(NOSES / 2) - BODY.right
      bunnies[1].x = middle + Math.ceil(NOSES / 2) - (FRAME - 1 - BODY.right)
    }

    // a frame of a sheet as one solid shape in the rim's colour (made once per frame, then kept)
    const rims = new Map<string, HTMLCanvasElement>()
    const rimOf = (sheet: HTMLImageElement, frame: number) => {
      const key = sheet.src + frame
      let shape = rims.get(key)
      if (!shape) {
        shape = document.createElement('canvas')
        shape.width = FRAME
        shape.height = FRAME
        const pen = shape.getContext('2d')!
        pen.drawImage(sheet, frame * FRAME, 0, FRAME, FRAME, 0, 0, FRAME, FRAME)
        pen.globalCompositeOperation = 'source-in'
        pen.fillStyle = RIM
        pen.fillRect(0, 0, FRAME, FRAME)
        rims.set(key, shape)
      }
      return shape
    }

    const dot = (x: number, y: number, colour: string, size = 1) => {
      context.fillStyle = colour
      context.fillRect(Math.round(x), Math.round(y), size, size)
    }

    const jump = (bunny: Bunny, now: number) => {
      if (now - bunny.jumped < JUMP_TAKES + 0.2) return
      bunny.jumped = now
      // (it goes up between the two, a little towards the one that jumped)
      hearts.push({ x: Math.round((bunnies[0].x + BODY.right + bunnies[1].x + FRAME - 1 - BODY.right) / 2) + (bunny.facing === 1 ? -2 : 2), y: ground - 21, born: now })
    }

    const draw = (now: number) => {
      context.fillStyle = SKY
      context.fillRect(0, 0, width, height)
      // stars: most stay faint, each lights up for a moment now and then
      for (const star of stars) {
        const y = star.y * (ground - 20)
        if (y > hills[Math.min(width - 1, Math.floor(star.x * width))] - 2) continue
        const lit = !calm && (now + star.offset) % star.period < 0.35
        dot(star.x * width, y, STARS[lit ? 2 : star.level])
      }
      // the moon
      const moonX = Math.round(width * 0.84), moonY = Math.round(Math.max(14, height * 0.2)), r = Math.max(4, Math.round(Math.min(width, height) * 0.04))
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) dot(moonX + dx, moonY + dy, MOON)
      dot(moonX - Math.round(r * 0.4), moonY - Math.round(r * 0.2), CRATER, Math.max(1, Math.round(r * 0.35)))
      dot(moonX + Math.round(r * 0.3), moonY + Math.round(r * 0.35), CRATER, Math.max(1, Math.round(r * 0.25)))
      // hills, ground and its edge
      context.fillStyle = HILLS
      hills.forEach((top, x) => context.fillRect(x, top, 1, ground - top))
      context.fillStyle = GROUND
      context.fillRect(0, ground, width, height - ground)
      context.fillStyle = EDGE
      context.fillRect(0, ground, width, 1)
      // a few pebbles in the ground
      context.fillStyle = HILLS
      for (const pebble of pebbles) context.fillRect(Math.round(pebble.x * width), ground + 3 + Math.round(pebble.y * (height - ground - 5)), 1 + (pebble.x * 97 % 1 < 0.3 ? 1 : 0), 1)
      for (const tuft of tufts) { context.fillStyle = TUFT; context.fillRect(tuft.x, ground - tuft.h, 1, tuft.h) }
      for (const flower of flowers) {
        const x = Math.round(flower.x * width)
        context.fillStyle = EDGE
        context.fillRect(x, ground - flower.stem, 1, flower.stem)
        dot(x, ground - flower.stem - 1, flower.pink ? PINK : BLUE)
      }
      // the bunnies, breathing, their feet on the edge of the ground; a jump lifts one in a little arc
      for (const bunny of bunnies) {
        if (!bunny.sheet.complete || !bunny.sheet.naturalWidth) continue
        const frame = calm ? 0 : Math.floor(now * FPS + bunny.phase) % FRAMES
        const into = (now - bunny.jumped) / JUMP_TAKES
        const lift = into >= 0 && into < 1 ? Math.round(Math.sin(Math.PI * into) * JUMP) : 0
        const y = ground - BODY.feet - lift
        if (bunny.rim) {
          const outline = rimOf(bunny.sheet, frame)
          // (left, right and above: below its feet is the ground)
          for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) context.drawImage(outline, bunny.x + dx, y + dy)
        }
        context.save()
        if (bunny.facing === 1) context.drawImage(bunny.sheet, frame * FRAME, 0, FRAME, FRAME, bunny.x, y, FRAME, FRAME)
        else {
          context.translate(bunny.x + FRAME, y)
          context.scale(-1, 1)
          context.drawImage(bunny.sheet, frame * FRAME, 0, FRAME, FRAME, 0, 0, FRAME, FRAME)
        }
        context.restore()
      }
      // hearts go up and blink out
      for (let i = hearts.length - 1; i >= 0; i--) {
        const heart = hearts[i], age = (now - heart.born) / HEART_TAKES
        if (age >= 1) { hearts.splice(i, 1); continue }
        if (age > 0.7 && Math.floor(age * 30) % 2) continue
        const y = heart.y - Math.round(age * 12), x = heart.x + Math.round(Math.sin(age * 6) * 1.5)
        HEART.forEach((row, j) => [...row].forEach((c, k) => { if (c === 'X') dot(x + k - 2, y + j, PINK) }))
      }
      // fireflies: they wander, glow for a while (a bright pixel in a ring of its darker colour) and go dark
      for (const fly of flies) {
        const phase = ((now + fly.offset) % fly.period) / fly.period
        if (phase > 0.75) continue
        const x = fly.x * width, y = height * 0.28 + fly.y * (ground - 3 - height * 0.28)
        if (phase < 0.6) {
          const dim = fly.pink ? PINK_DIM : BLUE_DIM
          dot(x - 1, y, dim); dot(x + 1, y, dim); dot(x, y - 1, dim); dot(x, y + 1, dim)
        }
        dot(x, y, phase < 0.6 ? (fly.pink ? PINK : BLUE) : (fly.pink ? PINK_DIM : BLUE_DIM))
      }
    }

    // the fireflies' wandering, in shares of the screen
    const move = (seconds: number, now: number) => {
      for (const fly of flies) {
        const heading = fly.turn + Math.sin(now * 0.4 + fly.wobble) * 1.6
        fly.x = (fly.x + Math.cos(heading) * fly.speed * seconds / Math.max(1, width) + 1) % 1
        fly.y += Math.sin(heading) * fly.speed * 0.6 * seconds / Math.max(1, ground)
        if (fly.y < 0 || fly.y > 1) { fly.y = Math.min(1, Math.max(0, fly.y)); fly.turn = -fly.turn }
      }
    }

    // a bunny under the pointer can be clicked or tapped
    const bunnyAt = (event: PointerEvent) => {
      const box = element.getBoundingClientRect()
      const x = (event.clientX - box.left) / scale, y = (event.clientY - box.top) / scale
      return bunnies.find((b) => {
        const left = b.facing === 1 ? b.x + BODY.left : b.x + FRAME - 1 - BODY.right
        return x >= left - 1 && x <= left + BODY.right - BODY.left + 1 && y >= ground - (BODY.feet - BODY.top) - 2 && y <= ground + 1
      })
    }
    const onMove = (event: PointerEvent) => { element.style.cursor = bunnyAt(event) ? 'pointer' : '' }
    const onDown = (event: PointerEvent) => { const bunny = bunnyAt(event); if (bunny) jump(bunny, clock()) }

    const started = performance.now()
    const clock = () => (performance.now() - started) / 1000
    let frameId = 0, last = 0, drawn = -1, nextJump = 3 + random() * 4
    const tick = () => {
      frameId = requestAnimationFrame(tick)
      const now = clock()
      if (now - drawn < 1 / DRAWS) return
      move(Math.min(0.1, now - last), now)
      last = now
      // now and then one of them jumps by itself
      if (now > nextJump) { jump(bunnies[random() < 0.5 ? 0 : 1], now); nextJump = now + 4 + random() * 6 }
      draw(now)
      drawn = now
    }

    layout()
    const shown = () => draw(clock())
    sheets.black.src = SHEETS.black
    sheets.white.src = SHEETS.white
    sheets.black.onload = shown
    sheets.white.onload = shown
    const resized = new ResizeObserver(() => { layout(); draw(clock()) })
    resized.observe(holder)
    element.addEventListener('pointermove', onMove)
    element.addEventListener('pointerdown', onDown)
    if (calm) shown()
    else frameId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frameId)
      resized.disconnect()
      element.removeEventListener('pointermove', onMove)
      element.removeEventListener('pointerdown', onDown)
      sheets.black.onload = null
      sheets.white.onload = null
    }
  }, [])

  return (
    <div ref={box} className={s.meadow} aria-hidden>
      <canvas ref={canvas} className={s.canvas} />
    </div>
  )
}
