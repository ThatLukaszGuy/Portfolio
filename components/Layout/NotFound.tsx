import React from 'react'
import Link from 'next/link'
import { BunnyMeadow } from './BunnyMeadow'
import marks from '../Landing/Landing.module.css'
import s from './NotFound.module.css'

// The page for an address that does not exist: exactly one screen, the bunnies' meadow behind
// it (BunnyMeadow.tsx) and the words of the old 404 page over it.
export const NotFound = () => (
  <div className={s.page}>
    <BunnyMeadow />
    <div className={s.words}>
      <h1 className={`landing-header ${s.oops}`}>...OOPs</h1>
      <p className={s.lost}>The Page you requested couldn&apos;t be found</p>
      <p className={s.hint}>
        Try double checking the url you entered or simply <Link href='/home' className={`${marks.mark} ${marks.markPink}`}>return home</Link>. The original Link might have been moved or edited.
      </p>
    </div>
  </div>
)
