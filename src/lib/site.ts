// Site-wide identity and links. One place to edit; components read from here.
export const site = {
  name: 'Caesar Juarez Jr.',
  // Used for absolute URLs in Open Graph tags, canonical links, the sitemap and robots.txt
  url: 'https://caesarjr.com',
  role: 'Platform engineer',
  email: 'hello@caesarjr.com',
  linkedin: 'https://www.linkedin.com/in/cesar-juarez/',
  github: 'https://github.com/SEKCJ'
} as const

// Generated after `next build` by scripts/resume-pdf.ts, which imports this file
// directly with Node, so keep site.ts free of imports
export const RESUME_PDF_PATH = '/resume/Caesar-Juarez-Jr-Resume.pdf'

export type NavItem = {
  href: string
  label: string
}

// Trailing slashes match the static export's URLs (trailingSlash: true)
export const navItems: readonly NavItem[] = [
  { href: '/projects/', label: 'Projects' },
  { href: '/resume/', label: 'Resume' }
]

export const contactLinks: readonly NavItem[] = [
  { href: `mailto:${site.email}`, label: 'Email' },
  { href: site.linkedin, label: 'LinkedIn' },
  { href: site.github, label: 'GitHub' }
]
