// has to be server component
import { Space_Grotesk } from 'next/font/google'
import { Loader } from '../components/Layout/Loader';
import '../styles/globals.css'
import { Providers } from "./providers";
import { SceneWarmup } from '../components/Layout/SceneWarmup';
import { TouchMark } from '../components/Layout/TouchMark';
import { ScreenVeil } from '../components/Layout/ScreenVeil';
import {Suspense} from 'react'
import { siteMeta } from '../components/Layout/siteMeta'
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from '../const'

// The text font of the whole site (theme/theme.ts makes it the default; the display font
// "cyber" is set where it is used, in styles/globals.css). It is fetched once when the site
// is built and served from the site itself. "latin-ext" is the part with the Ł.
const textFont = Space_Grotesk({ subsets: ['latin', 'latin-ext'], display: 'swap', variable: '--font-text' })


// what a page has when it says nothing itself (every page builds its own set, components/Layout/siteMeta.ts)
export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  ...siteMeta
}
 
export default function RootLayout({children}) {




    return (
      <html lang="en" className={textFont.variable}>
        <head>

        </head>
        <body>
          <header></header>
          <ScreenVeil />
          <main>
            <Providers>
              <Suspense fallback={<Loader/>}>
                  {children}
              </Suspense>
            </Providers>
          </main>
          <SceneWarmup />
          <TouchMark />
        </body>
      </html>
    );
  }