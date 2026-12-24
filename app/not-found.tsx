import React from 'react'
import { Nav } from '../components/Layout/Nav'
import { NotFound } from '../components/Layout/NotFound'
import { titleOf } from '../components/Layout/siteMeta'

export const viewport = {
  themeColor: '#000105',
}
 

// (not to be listed by search engines; icons and the rest come from app/layout.tsx)
export const metadata = {
  title: { absolute: titleOf('404') },
  robots: { index: false },
}

export default function page() {
  return (
    <>
        <Nav />
        <NotFound/>
    </>
  )
}