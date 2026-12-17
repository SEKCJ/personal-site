import { ogCard } from '@/lib/og-image'
import { getProject, getProjectSlugs } from '@/lib/projects'

// One preview image per case study: out/projects/<slug>/og.png
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams () {
  return getProjectSlugs().map(slug => ({ slug }))
}

export async function GET (_request: Request, { params }: RouteContext<'/projects/[slug]/og.png'>) {
  const { slug } = await params
  const { meta } = await getProject(slug)
  return ogCard({ eyebrow: 'Case study', title: meta.title, subtitle: meta.summary })
}
