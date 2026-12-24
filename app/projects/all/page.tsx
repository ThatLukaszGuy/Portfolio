import React from 'react'
import { Footer } from '../../../components/Layout/Footer'
import { Nav } from '../../../components/Layout/Nav'
import { pageMeta } from '../../../components/Layout/siteMeta'
import { ProjectList } from '../../../components/Projects/ProjectList'
import { Subpage } from '../../../components/Projects/Subpage'

export const viewport = {
  themeColor: '#000105',
}

export const metadata = pageMeta('/projects/all')

export default function all() {
  return (
    <>
      <Nav />
      <Subpage kind='life' title='Projects'>
        <ProjectList />
      </Subpage>
      <Footer />
    </>
  )
}
