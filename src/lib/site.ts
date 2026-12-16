// Site-wide identity and links. One place to edit; components read from here.
export const site = {
  name: 'Caesar Juarez Jr.',
  email: 'placeholder@gmail.com',
  linkedin: 'https://www.linkedin.com/in/cesar-juarez/',
  github: 'https://github.com/SEKCJ'
} as const

// Home page copy. TODO(caesar): rewrite the intro in your own words
export const home = {
  headline: 'Platform engineer: AWS, Terraform, release engineering, reliability',
  intro: [
    'I build and run the infrastructure and delivery pipelines that software teams ship on: AWS accounts defined in Terraform, CI/CD that deploys safely on every merge, and the monitoring that tells you when something is wrong before your users do.',
    'Before moving into platform work I spent years as an application developer, so I know what developers need from a platform and where it slows them down.'
  ],
  lookingFor: 'Open to DevOps, Platform, Cloud and SRE roles.'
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

export const contactLinks: readonly NavItem[] = [
  { href: `mailto:${site.email}`, label: 'Email' },
  { href: site.linkedin, label: 'LinkedIn' },
  { href: site.github, label: 'GitHub' }
]
