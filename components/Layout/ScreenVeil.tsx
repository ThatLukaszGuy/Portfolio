"use client"
import React, { useEffect, useRef, useSyncExternalStore } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { SimCanvas } from '../Projects/SimCanvas'
import { ALLEY, endPassage, exitScreen, getPassage, getWish, nothing, onPassage, onVeilAmount, SCREEN_OF, wishSees } from '../Projects/screenPassage'
import s from './ScreenVeil.module.css'

// What you see while you go through one of the alley's monitors (Projects/screenPassage.ts):
// the monitor's own picture, laid over the whole view. It sits in the layout, so it is still
// there when the page underneath is replaced.
//   in   It comes up as the camera closes in on the screen (the alley says how far, and how
//        large the screen looks, so that the picture lies exactly on it), stays while the page
//        behind the monitor is fetched, and goes once that page has drawn its hero, which is
//        the same picture.
//   out  It comes up over that page, asks for the alley, and goes as the alley's camera draws
//        back from the screen (again the alley says how far). When the browser's back button
//        leads from such a page to the alley, it is there at once instead, over the alley.

// the longest it waits for the other side before giving up, in seconds
const WAITS = 10
// in: how long it takes to let go once the page is there, in seconds
const LETS_GO = 0.25
// out: how long it takes to come up over the page, in seconds
const COMES_UP = 0.15

export const ScreenVeil = () => {
  const passage = useSyncExternalStore(onPassage, getPassage, nothing)
  const wish = useSyncExternalStore(onPassage, getWish, nothing)
  const pathname = usePathname()
  const router = useRouter()
  const veil = useRef<HTMLDivElement>(null)

  // while a passage is under way: shows as much of the picture as the alley says, and does not wait for ever
  const kind = passage?.kind
  useEffect(() => {
    const element = veil.current
    if (!kind || !element) return
    onVeilAmount((amount, size) => {
      element.style.opacity = String(amount)
      element.style.transform = size < 1 ? `scale(${size})` : ''
      element.style.pointerEvents = amount > 0 ? 'auto' : 'none'
    })
    const giveUp = window.setTimeout(endPassage, WAITS * 1000)
    return () => {
      onVeilAmount(null)
      window.clearTimeout(giveUp)
    }
  }, [kind])

  // in: the page behind the monitor is there with the same picture: let go
  const arrived = passage?.arrived ?? false
  useEffect(() => {
    const element = veil.current
    if (!arrived || !element) return
    // (from here on the alley has no say: it may still be around for a frame or two)
    onVeilAmount(null)
    element.style.transition = `opacity ${LETS_GO}s ease-out`
    element.style.opacity = '0'
    const gone = window.setTimeout(endPassage, LETS_GO * 1000 + 50)
    return () => window.clearTimeout(gone)
  }, [arrived])

  // The browser's back button, from a page behind a monitor to the alley: out through that
  // screen too. (The browser is already on its way, so there is nothing to ask for.)
  const here = useRef(pathname)
  useEffect(() => { here.current = pathname }, [pathname])
  useEffect(() => {
    const back = () => {
      const kind = SCREEN_OF[here.current]
      if (!kind || window.location.pathname !== ALLEY) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      exitScreen(kind, here.current, true)
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])

  // out: come up over the page, and once the page cannot be seen any more, ask for the alley
  // (after the back button the picture is there from the start: see the markup below)
  const out = passage?.way === 'out'
  const popped = passage?.popped ?? false
  useEffect(() => {
    const element = veil.current
    if (!out || !element) return
    element.style.pointerEvents = 'auto'
    if (popped) return
    element.style.transition = `opacity ${COMES_UP}s ease-in`
    // (looked at once, so that the change has a start to set off from)
    void element.offsetWidth
    element.style.opacity = '1'
    const covered = window.setTimeout(() => {
      element.style.transition = ''
      router.push(ALLEY)
    }, COMES_UP * 1000 + 40)
    return () => window.clearTimeout(covered)
  }, [out, popped, router])

  // somewhere else than where the passage starts or ends: nothing to wait for
  const lost = passage !== null && pathname !== passage.from && pathname !== passage.to
  useEffect(() => {
    if (lost) endPassage()
  }, [lost])

  // a wish to be taken into a monitor is told where one is, so that it does not outlive its moment
  useEffect(() => {
    if (wish) wishSees(pathname)
  }, [wish, pathname])

  if (!passage) return null

  return (
    <div ref={veil} className={s.veil} style={passage.popped ? { opacity: 1 } : undefined} aria-hidden>
      <SimCanvas kind={passage.kind} className={s.picture} />
    </div>
  )
}
