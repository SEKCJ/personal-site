import { site } from '@/lib/site'
import { ContactLinks } from './contact-links'

export function SiteFooter () {
  return (
    <footer id='contact' className='print:hidden border-t border-neutral-200 dark:border-neutral-800'>
      <div className='mx-auto flex max-w-3xl flex-col gap-3 px-4 py-6 text-sm text-neutral-600 sm:flex-row sm:items-center sm:justify-between dark:text-neutral-400'>
        <p>© {new Date().getFullYear()} {site.name}</p>
        <ContactLinks />
      </div>
    </footer>
  )
}
