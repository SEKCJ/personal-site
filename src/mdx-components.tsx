import type { MDXComponents } from 'mdx/types'
import { Diagram } from '@/components/diagram'

// Required by @next/mdx in the App Router. Maps Markdown output to styled elements
// (instead of @tailwindcss/typography) and makes <Diagram> available in every
// .mdx file without an import.
const components: MDXComponents = {
  h2: props => <h2 className='mt-10 mb-3 border-l-4 border-accent-500 pl-3 text-xl font-semibold tracking-tight' {...props} />,
  h3: props => <h3 className='mt-6 mb-2 text-lg font-semibold' {...props} />,
  p: props => <p className='my-4 leading-relaxed text-neutral-700 dark:text-neutral-300' {...props} />,
  ul: props => <ul className='my-4 list-disc space-y-1 pl-6 text-neutral-700 dark:text-neutral-300' {...props} />,
  ol: props => <ol className='my-4 list-decimal space-y-1 pl-6 text-neutral-700 dark:text-neutral-300' {...props} />,
  a: props => <a className='text-accent-700 underline decoration-accent-300 underline-offset-4 hover:decoration-accent-700 dark:text-accent-300 dark:decoration-accent-700 dark:hover:decoration-accent-300' {...props} />,
  strong: props => <strong className='font-semibold text-neutral-900 dark:text-neutral-100' {...props} />,
  code: props => <code className='rounded bg-neutral-100 px-1 py-0.5 text-sm dark:bg-neutral-800' {...props} />,
  Diagram
}

export function useMDXComponents (): MDXComponents {
  return components
}
