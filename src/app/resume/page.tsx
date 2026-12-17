import type { MDXComponents } from 'mdx/types'
import { Org, Role } from '@/components/resume'
import { pageMetadata } from '@/lib/metadata'
import { getResume } from '@/lib/resume'
import { RESUME_PDF_PATH, site } from '@/lib/site'

// The <title> also becomes the PDF's document title
export const metadata = pageMetadata({
  title: 'Resume',
  description: `Resume of ${site.name}, ${site.role.toLowerCase()}: AWS, Terraform, CI/CD, release governance and incident response. Web version and PDF download.`,
  path: '/resume/'
})

// Tighter than the case-study styles: a resume is dense and has to print well
const resumeComponents: MDXComponents = {
  h2: props => (
    <h2
      className='mt-8 mb-3 border-b border-neutral-200 pb-1 text-sm font-semibold tracking-wider uppercase dark:border-neutral-800 print:mt-4 print:mb-2'
      {...props}
    />
  ),
  p: props => <p className='my-2 leading-relaxed text-neutral-700 dark:text-neutral-300 print:my-1 print:leading-snug' {...props} />,
  ul: props => <ul className='mt-1.5 list-disc space-y-1 pl-5 text-neutral-700 dark:text-neutral-300 print:mt-1 print:space-y-0.5 print:leading-snug [&>li]:print:break-inside-avoid' {...props} />,
  strong: props => <strong className='font-semibold text-neutral-900 dark:text-neutral-100' {...props} />,
  Org,
  Role
}

const contact = [
  { href: `mailto:${site.email}`, label: site.email },
  { href: site.github, label: site.github.replace(/^https:\/\/(www\.)?/, '') },
  { href: site.linkedin, label: site.linkedin.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '') }
]

export default async function ResumePage () {
  const { meta, Body } = await getResume()

  return (
    <article className='text-[0.95rem] print:text-[10pt]'>
      <header className='flex flex-col gap-2'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <h1 className='text-3xl font-semibold tracking-tight print:text-2xl'>{site.name}</h1>
          <a
            href={RESUME_PDF_PATH}
            download
            className='inline-flex items-center rounded-md bg-accent-700 px-4 py-2 text-sm font-medium text-white hover:bg-accent-800 dark:bg-accent-400 dark:text-neutral-950 dark:hover:bg-accent-300 print:hidden'
          >
            Download PDF
          </a>
        </div>
        <p className='text-neutral-600 dark:text-neutral-400'>{meta.tagline}</p>
        <ul className='flex flex-wrap gap-x-4 gap-y-1 text-sm'>
          {contact.map(item => (
            <li key={item.href}>
              <a href={item.href} className='rounded underline underline-offset-4'>{item.label}</a>
            </li>
          ))}
        </ul>
      </header>

      <Body components={resumeComponents} />
    </article>
  )
}
