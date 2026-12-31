import React from 'react'
import Link from 'next/link'
import b from '../Landing/Below.module.css'
import marks from '../Landing/Landing.module.css'
import s from './TextPage.module.css'

// A page that is only text, set as the texts of home's about section are (their styles,
// Landing/Below.module.css) but without the box: the title as the greeting is there, the sections
// as the texts under it, straight on a flat ground. "lead" is one line under the title.
export const TextPage = ({ title, lead, children }: { title: string, lead: string, children: React.ReactNode }) => (
  <div className={`${b.root} ${s.page}`}>
    <div className={b.narrow}>
      <h1 className={b.hi}><span>{title}</span></h1>
      <p className={`${b.para} ${s.lead}`}>{lead}</p>
      <div className={s.sections}>{children}</div>
    </div>
  </div>
)

// (an id makes a section a place links can lead to: /legal#copyright)
export const Section = ({ title, id, children }: { title: string, id?: string, children: React.ReactNode }) => (
  <section id={id} className={b.block}>
    <h2 className={b.label}><span className={b.hash} aria-hidden>#</span> {title}</h2>
    {children}
  </section>
)

// between two parts of a page that have different subjects
export const Spacer = () => <hr className={s.spacer} />

export const Para = ({ children }: { children: React.ReactNode }) => <p className={b.para}>{children}</p>

// a link in the text, as home has them; a page of another site opens beside this one
export const TextLink = ({ href, children }: { href: string, children: React.ReactNode }) => {
  const look = `${marks.mark} ${marks.markPink}`
  if (href.startsWith('/')) return <Link className={look} href={href}>{children}</Link>
  const beside = href.startsWith('http')
  return <a className={look} href={href} target={beside ? '_blank' : undefined} rel={beside ? 'noreferrer' : undefined}>{children}</a>
}
