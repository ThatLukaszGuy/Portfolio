import React from 'react'

import { Scene } from '../../components/Projects/Scene'
import { pageMeta } from '../../components/Layout/siteMeta'

export const viewport = {
  themeColor: '#0f0f0f',
}
 

export const metadata = pageMeta('/projects', 'Projects')
export default function projects() {
  return (
    <>
        <Scene />

    </>
  )
}
