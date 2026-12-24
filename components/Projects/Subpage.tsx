import React from 'react'
import { SimHero } from './SimHero'
import { type Kind } from './sceneparts/sharedScreens'
import s from './Subpage.module.css'

// A page behind one of the alley's monitors: the monitor's picture as its hero, then the page's
// own content on the same dark ground. Each page has the colour of its monitor.
export const Subpage = ({ kind, title, children }: { kind: Kind, title: string, children: React.ReactNode }) => (
  <div className={`${s.page} ${s[kind]}`}>
    <SimHero kind={kind} title={title} />
    <div className={s.content}>{children}</div>
  </div>
)

// what stands on a page that has nothing to show yet
export const ComingSoon = () => (
  <p className={s.soon}>Coming soon :)<span className={s.caret} aria-hidden /></p>
)
