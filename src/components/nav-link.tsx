'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { NavItem } from '@/lib/site'

const stripSlash = (path: string) => path.replace(/\/+$/, '') || '/'

// Client Component only because it reads the current URL to mark the active link
export function NavLink ({ href, label }: NavItem) {
  const pathname = usePathname()
  const current = stripSlash(pathname)
  const target = stripSlash(href)
  // A case study under /projects/ still highlights "Projects"
  const active = current === target || current.startsWith(`${target}/`)

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className='rounded px-2 py-1 text-sm font-medium text-neutral-600 hover:text-neutral-900 aria-[current=page]:text-accent-700 aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8 dark:text-neutral-300 dark:hover:text-white dark:aria-[current=page]:text-accent-300'
    >
      {label}
    </Link>
  )
}
