import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ScrollRail } from './ScrollRail'
import { SimCanvas } from './SimCanvas'
import { credits, licence } from './credits'
import { Hash } from './Hash'
import { type Project } from './projects'
import s from './Subpage.module.css'

// The page of one project: a strip of the Projects monitor's picture across the top, the way
// back to the list, the project's name, its one line and its short version (the list shows
// only the one line), then what the page has to say and the way to the code.
export const ProjectPage = ({ project, children }: { project: Project, children?: React.ReactNode }) => (
  <div className={`${s.page} ${s.life}`}>
    <header className={s.top}>
      <SimCanvas kind='life' className={s.strip} />
      <div className={s.heading}>
        <Link href='/projects/all' className={`${s.back} ${s.link}`}>Projects</Link>
        <h1 className={s.pageTitle}><span>{project.name}</span></h1>
        <p className={s.lead}>{project.summary}</p>
        {project.tldr ? (
          <div className={`${s.panel} ${s.tldrPanel}`}>
            <h2 className={s.cardTitle}><Hash />TL;DR</h2>
            <p className={s.tldrText}>{project.tldr}</p>
          </div>
        ) : null}
      </div>
    </header>
    <div className={s.content}>
      {children}
      <p className={s.out}>
        <a className={s.button} href={project.github} target='_blank' rel='noreferrer'><span className={s.buttonFace}>{project.repoLabel ?? 'View repo'}</span></a>
      </p>
    </div>
    <ScrollRail />
  </div>
)

// a paragraph of a project's page
export const Text = ({ children }: { children: React.ReactNode }) => <p className={s.text}>{children}</p>

// A picture on a project's page, as wide as the page's column: a file under public/ (src is
// its address, width and height its own size in pixels, alt says what it shows). The browser
// is sent a copy no larger than it needs.
export const Shot = ({ src, width, height, alt }: { src: string, width: number, height: number, alt: string }) => (
  <figure className={s.shot}>
    <div className={s.frame}>
      <Image src={src} width={width} height={height} alt={alt} sizes='(max-width: 56rem) 100vw, 53rem' />
    </div>
  </figure>
)

// The 3D models of the two scenes and who made them (credits.ts), as cards: title, author and
// licence are links, as the licence asks (only the title looks like one until the pointer is on
// the others), with a note on what was changed.
export const Credits = () => (
  <>
    <h2 id='credits' className={s.label}><Hash />Credits</h2>
    <div className={s.cards}>
      {credits.map((credit) => (
        <p key={credit.title} className={`${s.panel} ${s.creditCard}`}>
          <span className={s.cardTitle}><Hash /><a className={s.link} href={credit.sourceUrl} target='_blank' rel='noreferrer'>{credit.title}</a></span>
          {' by '}
          <a className={s.quiet} href={credit.authorUrl} target='_blank' rel='noreferrer'>{credit.author}</a>
          {', '}
          <a className={s.quiet} href={licence.url} target='_blank' rel='noreferrer'>{licence.name}</a>
          <span className={s.changes}>{credit.changes}</span>
        </p>
      ))}
    </div>
  </>
)
