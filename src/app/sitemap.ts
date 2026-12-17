import type { MetadataRoute } from 'next'
import { getProjectSlugs } from '@/lib/projects'
import { site } from '@/lib/site'

// Built to out/sitemap.xml. Every indexable page; URLs match the trailing-slash
// form the site serves so search engines don't see duplicates.
export const dynamic = 'force-static'

export default function sitemap (): MetadataRoute.Sitemap {
  const paths = ['/', '/projects/', ...getProjectSlugs().map(slug => `/projects/${slug}/`), '/resume/']
  return paths.map(path => ({ url: new URL(path, site.url).toString() }))
}
