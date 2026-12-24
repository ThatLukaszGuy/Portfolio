// The two simulations shown on the alley monitors. Plain number crunching on small grids,
// no rendering code in here: LiveScreen.tsx turns the result into a picture.

export type Simulation = {
  cols: number
  rows: number
  // moves the simulation forward; returns false when nothing changed this frame
  advance: (seconds: number) => boolean
  // writes the current state into an RGBA pixel buffer of cols x rows
  paint: (pixels: Uint8Array) => void
}

// ---------------------------------------------------------------------------------------------
// Conway's Game of Life. Cells that die leave a trail that fades, cells that are born flash.
export function createLife(cols: number, rows: number): Simulation {
  const count = cols * rows
  let cells = new Uint8Array(count)
  let next = new Uint8Array(count)
  const born = new Uint8Array(count)
  const trail = new Float32Array(count)
  let clock = 0
  let generation = 0
  let lastPopulation = -1
  let quiet = 0

  for (let i = 0; i < count; i++) cells[i] = Math.random() < 0.28 ? 1 : 0

  // drops a small random patch somewhere, so the board never freezes or dies out
  const sprinkle = () => {
    const x0 = Math.floor(Math.random() * cols)
    const y0 = Math.floor(Math.random() * rows)
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 10; x++) {
        if (Math.random() < 0.45) cells[((y0 + y) % rows) * cols + ((x0 + x) % cols)] = 1
      }
    }
  }

  const step = () => {
    let population = 0
    for (let y = 0; y < rows; y++) {
      const up = ((y + rows - 1) % rows) * cols
      const mid = y * cols
      const down = ((y + 1) % rows) * cols
      for (let x = 0; x < cols; x++) {
        const left = (x + cols - 1) % cols
        const right = (x + 1) % cols
        const neighbours =
          cells[up + left] + cells[up + x] + cells[up + right] +
          cells[mid + left] + cells[mid + right] +
          cells[down + left] + cells[down + x] + cells[down + right]
        const i = mid + x
        const alive = cells[i] === 1
        const lives = alive ? (neighbours === 2 || neighbours === 3) : neighbours === 3
        next[i] = lives ? 1 : 0
        born[i] = lives && !alive ? 1 : 0
        trail[i] = lives ? 1 : trail[i] * 0.8
        if (lives) population++
      }
    }
    const swap = cells
    cells = next
    next = swap

    generation++
    quiet = population === lastPopulation ? quiet + 1 : 0
    lastPopulation = population
    if (population < count * 0.05 || quiet > 10 || generation % 200 === 0) sprinkle()
  }

  return {
    cols,
    rows,
    advance: (seconds) => {
      clock += Math.min(seconds, 0.25)
      let changed = false
      while (clock > 0.13) {
        clock -= 0.13
        step()
        changed = true
      }
      return changed
    },
    paint: (pixels) => {
      for (let i = 0; i < count; i++) {
        pixels[i * 4] = cells[i] * 255
        pixels[i * 4 + 1] = cells[i] ? 0 : Math.round(trail[i] * 255)
        pixels[i * 4 + 2] = born[i] * 255
        pixels[i * 4 + 3] = 255
      }
    },
  }
}

// ---------------------------------------------------------------------------------------------
// Gray-Scott reaction-diffusion: spots that grow, stretch into worms, split and shrink.
// One of its two settings (the "kill" rate) drifts slowly across the screen and over time, so
// every area keeps cycling between growing and shrinking and the picture never settles.
//
// Cost is fixed and tiny: exactly one step per frame, and a new picture every fourth step.
export function createGrowth(cols: number, rows: number): Simulation {
  const count = cols * rows
  const FEED = 0.030
  const KILL = 0.062
  const KILL_SWING = 0.004
  const DRIFT_X = 2500 // steps for the drift to travel once across the screen
  const DRIFT_Y = 3700
  const STEPS_PER_PICTURE = 4
  const TAU = Math.PI * 2

  let a = new Float32Array(count).fill(1)
  let b = new Float32Array(count)
  let a2 = new Float32Array(count)
  let b2 = new Float32Array(count)
  const waveX = new Float32Array(cols)
  const waveY = new Float32Array(rows)
  let time = 0

  const seed = () => {
    for (let n = 0; n < 12; n++) {
      const cx = Math.floor(Math.random() * cols)
      const cy = Math.floor(Math.random() * rows)
      for (let y = -3; y <= 3; y++) {
        for (let x = -3; x <= 3; x++) {
          if (x * x + y * y > 9) continue
          const i = ((cy + y + rows) % rows) * cols + ((cx + x + cols) % cols)
          a[i] = 0.5
          b[i] = 0.9
        }
      }
    }
  }
  seed()

  const step = () => {
    for (let x = 0; x < cols; x++) waveX[x] = Math.sin(TAU * (x / cols + time / DRIFT_X))
    for (let y = 0; y < rows; y++) waveY[y] = KILL_SWING * Math.sin(TAU * (0.5 * y / rows + time / DRIFT_Y))

    for (let y = 0; y < rows; y++) {
      const up = ((y + rows - 1) % rows) * cols
      const mid = y * cols
      const down = ((y + 1) % rows) * cols
      const swing = waveY[y]
      for (let x = 0; x < cols; x++) {
        const left = (x + cols - 1) % cols
        const right = (x + 1) % cols
        const i = mid + x
        const A = a[i]
        const B = b[i]
        const spreadA =
          (a[up + x] + a[down + x] + a[mid + left] + a[mid + right]) * 0.2 +
          (a[up + left] + a[up + right] + a[down + left] + a[down + right]) * 0.05 - A
        const spreadB =
          (b[up + x] + b[down + x] + b[mid + left] + b[mid + right]) * 0.2 +
          (b[up + left] + b[up + right] + b[down + left] + b[down + right]) * 0.05 - B
        const reaction = A * B * B
        const kill = KILL + swing * waveX[x]
        const nextA = A + spreadA - reaction + FEED * (1 - A)
        const nextB = B + 0.5 * spreadB + reaction - (kill + FEED) * B
        a2[i] = nextA < 0 ? 0 : nextA > 1 ? 1 : nextA
        b2[i] = nextB < 0 ? 0 : nextB > 1 ? 1 : nextB
      }
    }
    let swap = a
    a = a2
    a2 = swap
    swap = b
    b = b2
    b2 = swap
    time++
  }

  return {
    cols,
    rows,
    advance: () => {
      step()

      // very rarely the pattern can die out completely; start it again if so
      if (time % 600 === 0) {
        let total = 0
        for (let i = 0; i < count; i++) total += b[i]
        if (total < count * 0.01) seed()
      }

      return time % STEPS_PER_PICTURE === 0
    },
    paint: (pixels) => {
      for (let i = 0; i < count; i++) {
        const value = b[i] * 2.6
        pixels[i * 4] = value > 1 ? 255 : Math.round(value * 255)
        pixels[i * 4 + 3] = 255
      }
    },
  }
}
