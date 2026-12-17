import Link from 'next/link'
import { StackList } from '@/components/stack-list'
import { pageMetadata } from '@/lib/metadata'
import { getProjects } from '@/lib/projects'

export const metadata = pageMetadata({
  title: 'Projects',
  description: 'Case studies from platform engineering and delivery work: problem, constraints, what I did and the result.',
  path: '/projects/'
})

// async Server Component: awaits the MDX imports at build time, ships plain HTML
export default async function ProjectsPage () {
  const projects = await getProjects()

  return (
    <div className='flex flex-col gap-8'>
      <header className='flex flex-col gap-2'>
        <h1 className='text-3xl font-semibold tracking-tight'>Projects</h1>
        <p className='text-neutral-700 dark:text-neutral-300'>
          Case studies from platform and delivery work. Clients are described, not named.
        </p>
      </header>

      <ul className='flex flex-col gap-4'>
        {projects.map(({ slug, meta }) => (
          <li key={slug}>
            <article className='relative flex flex-col gap-3 group rounded-lg border border-neutral-200 p-5 transition-colors hover:border-accent-500 dark:border-neutral-800 dark:hover:border-accent-500'>
              <h2 className='text-lg font-semibold tracking-tight group-hover:text-accent-700 dark:group-hover:text-accent-300'>
                {/* The ::after overlay makes the whole card clickable while keeping one link per card */}
                <Link href={`/projects/${slug}/`} className='rounded after:absolute after:inset-0 after:content-[""]'>
                  {meta.title}
                </Link>
              </h2>
              <p className='text-sm text-neutral-600 dark:text-neutral-400'>{meta.client}</p>
              <p className='text-neutral-700 dark:text-neutral-300'>{meta.summary}</p>
              <StackList stack={meta.stack} />
            </article>
          </li>
        ))}
      </ul>
    </div>
  )
}
