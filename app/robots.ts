import type { MetadataRoute } from 'next'
import { SITE_URL } from '../const'

// /robots.txt: every page may be read, and this is where the list of pages is
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
