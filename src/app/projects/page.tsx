import Link from 'next/link'
import { StackList } from '@/components/stack-list'
import { getProjects } from '@/lib/projects'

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
            <article className='relative flex flex-col gap-3 rounded-lg border border-neutral-200 p-5 hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600'>
              <h2 className='text-lg font-semibold tracking-tight'>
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
