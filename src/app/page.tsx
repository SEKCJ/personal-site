import Link from 'next/link'
import { ContactLinks } from '@/components/contact-links'
import { home } from '@/lib/site'

const buttonBase = 'inline-flex items-center rounded-md px-4 py-2 text-sm font-medium'

export default function HomePage () {
  return (
    <section aria-labelledby='headline' className='flex flex-col gap-6'>
      <h1 id='headline' className='text-3xl font-semibold tracking-tight text-balance sm:text-4xl'>
        {home.headline}
      </h1>

      {home.intro.map(paragraph => (
        <p key={paragraph} className='text-lg leading-relaxed text-neutral-700 dark:text-neutral-300'>
          {paragraph}
        </p>
      ))}

      <p className='font-medium'>{home.lookingFor}</p>

      <div className='flex flex-wrap gap-3'>
        <Link
          href='/projects/'
          className={`${buttonBase} bg-neutral-900 text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200`}
        >
          View projects
        </Link>
        <Link
          href='/resume/'
          className={`${buttonBase} border border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800`}
        >
          Read my resume
        </Link>
      </div>

      <div className='text-neutral-600 dark:text-neutral-400'>
        <h2 className='sr-only'>Contact</h2>
        <ContactLinks />
      </div>
    </section>
  )
}
