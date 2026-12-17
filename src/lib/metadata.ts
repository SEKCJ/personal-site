import type { Metadata } from 'next'
import { OG_SIZE } from './og-image'
import { site } from './site'

type PageMetadataInput = {
  title: string
  description: string
  // Route path with trailing slash, e.g. '/projects/'
  path: string
  type?: 'website' | 'article'
  // The home page uses its title as-is instead of '<title> | <name>'
  absoluteTitle?: boolean
  // Link-preview image path; defaults to the site-wide card
  image?: string
}

// Next merges metadata objects shallowly: a page that sets `openGraph` replaces
// the layout's `openGraph` completely. Building every page's metadata here keeps
// siteName, locale, URLs and the preview image consistent.
export function pageMetadata ({ title, description, path, type = 'website', absoluteTitle = false, image = '/og.png' }: PageMetadataInput): Metadata {
  const images = [{ url: image, ...OG_SIZE, alt: title, type: 'image/png' }]
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      siteName: site.name,
      locale: 'en_US',
      url: path,
      title,
      description,
      images
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images
    }
  }
}
