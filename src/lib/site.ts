// Site-wide identity and links. One place to edit; components read from here.
export const site = {
  name: 'Caesar Juarez Jr.',
  email: 'placeholder@gmail.com',
  linkedin: 'https://www.linkedin.com/in/cesar-juarez/',
  github: 'https://github.com/SEKCJ'
} as const

export type NavItem = {
  href: string
  label: string
}

// Trailing slashes match the static export's URLs (trailingSlash: true)
export const navItems: readonly NavItem[] = [
  { href: '/projects/', label: 'Projects' },
  { href: '/resume/', label: 'Resume' }
]
