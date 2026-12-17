import type { MDXComponents } from 'mdx/types'
import Link from 'next/link'
import { ContactLinks } from '@/components/contact-links'
import { getHome } from '@/lib/home'
import { pageMetadata } from '@/lib/metadata'
import { site } from '@/lib/site'

export async function generateMetadata () {
  const { meta } = await getHome()
  return pageMetadata({
    title: `${site.name} – ${site.role}`,
    description: meta.headline,
    path: '/',
    absoluteTitle: true
  })
}

const buttonBase = 'inline-flex items-center rounded-md px-4 py-2 text-sm font-medium'

// Overrides the global mdx-components styles for this page only: the intro is larger
// than body text in a case study
const introComponents: MDXComponents = {
  p: props => <p className='text-lg leading-relaxed text-neutral-700 dark:text-neutral-300' {...props} />
}

export default async function HomePage () {
  const { meta, Intro } = await getHome()

  return (
    <section aria-labelledby='headline' className='flex flex-col gap-6'>
      <h1 id='headline' className='text-3xl font-semibold tracking-tight text-balance sm:text-4xl'>
        {meta.headline}
      </h1>

      <Intro components={introComponents} />

      <p className='font-medium'>{meta.lookingFor}</p>

      <div className='flex flex-wrap gap-3'>
        <Link
          href='/projects/'
          className={`${buttonBase} bg-accent-700 text-white hover:bg-accent-800 dark:bg-accent-400 dark:text-neutral-950 dark:hover:bg-accent-300`}
        >
          View projects
        </Link>
        <Link
          href='/resume/'
          className={`${buttonBase} border border-accent-300 text-accent-800 hover:bg-accent-50 dark:border-accent-800 dark:text-accent-200 dark:hover:bg-accent-950`}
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
