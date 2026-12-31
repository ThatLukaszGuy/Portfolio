import type { MetadataRoute } from 'next'
import { projects } from '../components/Projects/projects'
import { SITE_URL } from '../const'

// /sitemap.xml: the pages of the site (a new project's page is added by projects.ts)
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ['/home', '/projects', '/projects/all', '/projects/research', ...projects.map((p) => '/projects/' + p.slug), '/legal']
  return pages.map((page) => ({ url: SITE_URL + page }))
}
