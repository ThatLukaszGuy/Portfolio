"use client"
import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AiOutlineArrowDown, AiOutlineArrowLeft } from 'react-icons/ai'
import { SimCanvas } from './SimCanvas'
import { ALLEY, arriveInScreen, leaveThroughScreen } from './screenPassage'
import { type Kind } from './sceneparts/sharedScreens'
import s from './SimHero.module.css'

// The top of the two pages behind the alley's monitors: the picture of the monitor you came
// through, as large as the first screen, with the page's title standing on it. The page
// itself starts below.

// Once the picture is on the page, whoever came in through the monitor has arrived (screenPassage.ts).
const ARRIVED: Record<Kind, () => void> = { life: () => arriveInScreen('life'), growth: () => arriveInScreen('growth') }

// The way back: out of the screen again, into the alley (screenPassage.ts).
const Out = ({ kind }: { kind: Kind }) => {
  const pathname = usePathname()
  return <Link href={ALLEY} onClick={(event) => leaveThroughScreen(event, pathname, kind)} className={`cyber ${s.out}`}><AiOutlineArrowLeft />Back</Link>
}

export const SimHero = ({ kind, title }: { kind: Kind, title: string }) => (
  <header className={s.hero}>
    <SimCanvas kind={kind} onDrawn={ARRIVED[kind]} className={s.canvas} />
    <div className={s.words}>
      <Out kind={kind} />
      <h1 className={`cyber ${s.title}`}>{title}</h1>
      <p className={`cyber ${s.hint}`}>Scroll down<AiOutlineArrowDown /></p>
    </div>
  </header>
)
