import React from 'react'
import Link from 'next/link'
import { Hash } from './Hash'
import { projects } from './projects'
import s from './Subpage.module.css'

// The projects, as cards. Each one leads to the project's own page.
// (No list elements on purpose: the site styles every list item for the nav, styles/globals.css.)
export const ProjectList = () => (
  <div className={s.cards}>
    {projects.map((project) => (
      <Link key={project.slug} href={'/projects/' + project.slug} className={s.card}>
        <span className={s.panel}>
          <span className={s.cardTitle}><Hash />{project.name}</span>
          <span className={s.cardText}>{project.summary}</span>
        </span>
      </Link>
    ))}
  </div>
)
