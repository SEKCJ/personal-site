import Link from 'next/link'
import { navItems, site } from '@/lib/site'
import { NavLink } from './nav-link'
import { ThemeToggle } from './theme-toggle'

export function SiteHeader () {
  return (
    <header className='print:hidden border-b border-neutral-200 dark:border-neutral-800'>
      {/* Sunset band: amber to the accent orange to rose */}
      <div aria-hidden='true' className='h-1 bg-linear-to-r from-amber-400 via-accent-500 to-rose-500' />
      <div className='mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3'>
        <Link href='/' className='rounded font-semibold tracking-tight'>
          {site.name}
        </Link>
        <div className='flex items-center gap-1'>
          <nav aria-label='Main'>
            <ul className='flex gap-1'>
              {navItems.map(item => (
                <li key={item.href}>
                  <NavLink {...item} />
                </li>
              ))}
            </ul>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
