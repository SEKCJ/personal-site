import type { Metadata } from 'next'
import Link from 'next/link'

// Exported as out/404.html; CloudFront returns it for missing paths (step 7).
// Next adds <meta name="robots" content="noindex"> to it automatically.
export const metadata: Metadata = {
  title: 'Page not found'
}

export default function NotFound () {
  return (
    <div className='flex flex-col gap-4'>
      <p className='text-sm font-medium text-neutral-600 dark:text-neutral-400'>404</p>
      <h1 className='text-3xl font-semibold tracking-tight'>Page not found</h1>
      <p className='text-neutral-700 dark:text-neutral-300'>
        That page doesn&apos;t exist or has moved.
      </p>
      <ul className='flex flex-wrap gap-4'>
        <li><Link href='/' className='rounded underline underline-offset-4'>Home</Link></li>
        <li><Link href='/projects/' className='rounded underline underline-offset-4'>Projects</Link></li>
        <li><Link href='/resume/' className='rounded underline underline-offset-4'>Resume</Link></li>
      </ul>
    </div>
  )
}
