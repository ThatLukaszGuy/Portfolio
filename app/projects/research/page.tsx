import React from 'react'
import { Footer } from '../../../components/Layout/Footer'
import { Nav } from '../../../components/Layout/Nav'
import { pageMeta } from '../../../components/Layout/siteMeta'
import { ComingSoon, Subpage } from '../../../components/Projects/Subpage'

export const viewport = {
  themeColor: '#000105',
}

export const metadata = pageMeta('/projects/research')

export default function research() {
  return (
    <>
      <Nav />
      <Subpage kind='growth' title='Research'>
        <ComingSoon />
      </Subpage>
      <Footer />
    </>
  )
}
