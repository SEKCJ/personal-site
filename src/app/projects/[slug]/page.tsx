import Link from 'next/link'
import { ProjectLinks } from '@/components/project-links'
import { StackList } from '@/components/stack-list'
import { pageMetadata } from '@/lib/metadata'
import { getProject, getProjectSlugs } from '@/lib/projects'

// One HTML page per .mdx file, built at `next build`
export function generateStaticParams () {
  return getProjectSlugs().map(slug => ({ slug }))
}

// Only the slugs above exist; any other /projects/<x>/ is a 404
export const dynamicParams = false

// generateMetadata: like `metadata`, but computed from the route's params
export async function generateMetadata ({ params }: PageProps<'/projects/[slug]'>) {
  const { slug } = await params
  const { meta } = await getProject(slug)
  return pageMetadata({ title: meta.title, description: meta.summary, path: `/projects/${slug}/`, type: 'article', image: `/projects/${slug}/og.png` })
}

export default async function CaseStudyPage ({ params }: PageProps<'/projects/[slug]'>) {
  const { slug } = await params
  const { meta, Content } = await getProject(slug)

  return (
    <article className='flex flex-col'>
      <Link href='/projects/' className='mb-6 self-start rounded text-sm text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'>
        ← All projects
      </Link>

      <header className='flex flex-col gap-3 border-b border-neutral-200 pb-6 dark:border-neutral-800'>
        <h1 className='text-3xl font-semibold tracking-tight text-balance'>{meta.title}</h1>
        <p className='text-lg text-neutral-700 dark:text-neutral-300'>{meta.summary}</p>
        <p className='text-sm text-neutral-600 dark:text-neutral-400'>{meta.client}</p>
        <StackList stack={meta.stack} />
        <ProjectLinks links={meta.links} />
      </header>

      {/* Block wrapper: margins between MDX elements collapse here, unlike inside the flex article */}
      <div>
        <Content />
      </div>
    </article>
  )
}
