"use client"
import React from 'react'
import { motion, useScroll } from 'framer-motion'
import s from './Subpage.module.css'

// How far down the page one is: a thin line at the right edge of the screen that fills with
// the page's colour from the top as the page is scrolled. Only the pages behind the alley's
// monitors have it (Subpage.tsx, ProjectPage.tsx); it stands last in the page so that it lies
// over the page's own pictures, and it takes no clicks.
export const ScrollRail = () => {
  const { scrollYProgress } = useScroll()

  return (
    <div className={s.rail} aria-hidden>
      <motion.div className={s.railFill} style={{ scaleY: scrollYProgress }} />
    </div>
  )
}
