import type { Metadata } from 'next'
import { FULL_NAME, SHARE, SITE_DESCRIPTION, SITE_KEYWORDS, SITE_TITLE, SITE_URL, TITLE_JOIN } from '../../const'

// The icons and the manifest, the same on every page. Made from assets/head.png (the whole
// head, its dark background pressed down to black so it stands out at 16 px): favicon.ico at the
// root (16, 32 and 48 px inside, corners slightly rounded and transparent; it is also where tools
// that never read the page's tags look), a 96 px picture for search results (Google asks for more
// than 48 px), the 180 px home screen icon for iPhones (square: iOS rounds it itself), and the
// manifest with the 192 and 512 px icons for Android, all under public/icons/.
export const siteMeta = {
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
      { url: '/icons/icon-96.png', sizes: '96x96', type: 'image/png' },
    ],
    apple: { url: '/icons/apple-touch-icon.png', sizes: '180x180' },
  },
  manifest: '/icons/site.webmanifest',
}

// a page's title followed by your name, as every page but home has it
export const titleOf = (name: string) => `${name}${TITLE_JOIN}${FULL_NAME}`

// What a page says about itself to search engines and to apps that show a preview card when a
// link to it is sent. A page listed in SHARE (const.ts) has its own card; any other page shows
// home's card (title, line, picture), and "tab" is then the name its browser tab shows. Every
// page builds its whole set here, because a page that sets only some of these would keep the
// rest from the layout.
export const pageMeta = (page: string, tab?: string): Metadata => {
  const own = SHARE[page]
  const share = own ?? SHARE['/home']
  const title = own?.title ? titleOf(own.title) : SITE_TITLE
  // (written texts may hold line breaks; a description is one line)
  const description = (share.description ?? SITE_DESCRIPTION).replace(/\s+/g, ' ').trim()
  const image = { url: share.image, width: 1200, height: 630, alt: share.imageAlt, type: 'image/jpeg' }
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: tab ? titleOf(tab) : title },
    description,
    keywords: SITE_KEYWORDS,
    authors: [{ name: FULL_NAME, url: '/home' }],
    alternates: { canonical: page },
    openGraph: { type: 'website', siteName: FULL_NAME, locale: 'en_US', url: page, title, description, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    ...siteMeta,
  }
}
