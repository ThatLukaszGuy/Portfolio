"use client"
import React, { useEffect, useRef, useState } from 'react'
import { Hash } from './Hash'
import s from './Subpage.module.css'

// A short clip on a project's page (a file pair under public/evolution/: <file>.mp4 and its
// still picture <file>.jpg), in a small player of the site's own: the frame of the pictures
// and one button in its middle, play or pause (a click on the picture does the same). A clip
// has no sound and runs over and over. It never starts by itself, and it stops when it
// leaves the screen. Nothing but the still picture is loaded before a clip first plays.
export const Clip = ({ file, label }: { file: string, label: string }) => {
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const element = video.current
    if (!element) return
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) element.pause()
    }, { threshold: 0.25 })
    seen.observe(element)
    return () => seen.disconnect()
  }, [])

  const toggle = () => {
    const element = video.current
    if (!element) return
    if (element.paused) element.play().catch(() => {})
    else element.pause()
  }

  return (
    <figure className={s.clip}>
      <figcaption className={s.caption}><Hash />{label}</figcaption>
      <div className={s.frame}>
        <video ref={video} className={s.film} src={`/evolution/${file}.mp4`} poster={`/evolution/${file}.jpg`}
          width={1440} height={900} muted loop playsInline preload='none'
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onClick={toggle} />
        <button type='button' className={playing ? `${s.toggle} ${s.running}` : s.toggle} onClick={toggle} aria-label={`${playing ? 'Pause' : 'Play'} the clip of ${label}`}>
          <svg viewBox='0 0 10 10' aria-hidden>
            {playing ? <path d='M1 0h3v10H1zM6 0h3v10H6z' /> : <path d='M1.5 0l8 5-8 5z' />}
          </svg>
        </button>
      </div>
    </figure>
  )
}
