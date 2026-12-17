import Link from 'next/link'
import type { ProjectLink } from '@/lib/project-meta'

const linkClass = 'inline-flex items-center gap-1 rounded-md border border-accent-300 px-3 py-1.5 text-sm font-medium text-accent-800 hover:bg-accent-50 dark:border-accent-800 dark:text-accent-200 dark:hover:bg-accent-950'

// Live app, repo and similar links for a case study. Paths on this site use
// <Link> (client navigation); external URLs are plain anchors.
export function ProjectLinks ({ links }: { links: ProjectLink[] }) {
  if (links.length === 0) return null

  return (
    <ul aria-label='Project links' className='flex flex-wrap gap-2'>
      {links.map(link => (
        <li key={link.href}>
          {link.href.startsWith('/')
            ? <Link href={link.href} className={linkClass}>{link.label}</Link>
            : (
                <a href={link.href} rel='noopener noreferrer' className={linkClass}>
                  {link.label}<span aria-hidden='true'>↗</span>
                </a>
              )}
        </li>
      ))}
    </ul>
  )
}
