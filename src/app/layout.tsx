import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { site } from '@/lib/site'
import { themeInitScript } from '@/lib/theme'
import './globals.css'

// Placeholder; full titles, descriptions and Open Graph tags come in step 6
export const metadata: Metadata = {
  title: site.name,
  description: 'Platform engineer: AWS, Terraform, release engineering, reliability'
}

export default function RootLayout ({ children }: LayoutProps<'/'>) {
  return (
    // The theme script adds class="dark" before React loads, so the server HTML and
    // the live DOM differ on purpose; this silences that one warning on <html> only
    <html lang='en' suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className='flex min-h-dvh flex-col bg-white text-neutral-900 antialiased dark:bg-neutral-950 dark:text-neutral-100'>
        <a
          href='#main'
          className='print:hidden sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow dark:focus:bg-neutral-900'
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id='main' className='mx-auto w-full max-w-3xl flex-1 px-4 py-10 print:max-w-none print:p-0'>
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  )
}
