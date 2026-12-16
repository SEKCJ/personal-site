'use client'

import { THEME_STORAGE_KEY } from '@/lib/theme'

// The icons switch with CSS (dark: variants), not React state. Server HTML and the
// first client render are identical, so there's no hydration mismatch or flicker.
export function ThemeToggle () {
  const toggle = () => {
    const dark = document.documentElement.classList.toggle('dark')
    try {
      localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light')
    } catch {
      // Storage can be blocked (private mode, strict settings); the toggle still works for this page
    }
  }

  return (
    <button
      type='button'
      onClick={toggle}
      aria-label='Toggle dark mode'
      title='Toggle dark mode'
      className='rounded p-2 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white'
    >
      {/* Moon: shown in light mode */}
      <svg aria-hidden='true' viewBox='0 0 24 24' className='size-5 dark:hidden' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
        <path d='M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z' />
      </svg>
      {/* Sun: shown in dark mode */}
      <svg aria-hidden='true' viewBox='0 0 24 24' className='hidden size-5 dark:block' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
        <circle cx='12' cy='12' r='4' />
        <path d='M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' />
      </svg>
    </button>
  )
}
