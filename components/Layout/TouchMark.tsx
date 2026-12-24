"use client"
import { useEffect } from 'react'

// Marks the page for as long as it is used by touch; styles/globals.css switches text selection
// off while the mark is there. (A browser puts its own handles on text that was selected by
// touch, and a page cannot hide them.) A click with a mouse takes the mark away again.
export const TouchMark = () => {

  useEffect(() => {
    const mark = (event: PointerEvent) => {
      if (event.pointerType === 'touch') document.documentElement.dataset.touch = ''
      else if (event.pointerType === 'mouse') delete document.documentElement.dataset.touch
    }

    window.addEventListener('pointerdown', mark, { passive: true })
    return () => window.removeEventListener('pointerdown', mark)
  }, [])

  return null
}
