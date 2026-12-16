import { site } from '@/lib/site'

const contactLinks = [
  { href: `mailto:${site.email}`, label: 'Email' },
  { href: site.linkedin, label: 'LinkedIn' },
  { href: site.github, label: 'GitHub' }
]

export function SiteFooter () {
  return (
    <footer id='contact' className='border-t border-neutral-200 dark:border-neutral-800'>
      <div className='mx-auto flex max-w-3xl flex-col gap-3 px-4 py-6 text-sm text-neutral-600 sm:flex-row sm:items-center sm:justify-between dark:text-neutral-400'>
        <p>© {new Date().getFullYear()} {site.name}</p>
        <ul className='flex gap-4'>
          {contactLinks.map(link => (
            <li key={link.label}>
              <a href={link.href} className='rounded underline-offset-4 hover:text-neutral-900 hover:underline dark:hover:text-white'>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
