import { expect, test } from '@playwright/test'

const isDark = () => document.documentElement.classList.contains('dark')

test.describe('theme', () => {
  test('follows a light OS setting on first visit', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    expect(await page.evaluate(isDark)).toBe(false)
  })

  test('follows a dark OS setting before the page renders', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    // domcontentloaded fires before React hydrates, so the class must come from the
    // inline <head> script, not from a component
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    expect(await page.evaluate(isDark)).toBe(true)
  })

  test('toggle switches the theme and the choice survives a reload', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    const toggle = page.getByRole('button', { name: 'Toggle dark mode' })

    await toggle.click()
    expect(await page.evaluate(isDark)).toBe(true)

    // Saved choice beats the OS setting
    await page.reload({ waitUntil: 'domcontentloaded' })
    expect(await page.evaluate(isDark)).toBe(true)

    await toggle.click()
    await page.reload({ waitUntil: 'domcontentloaded' })
    expect(await page.evaluate(isDark)).toBe(false)
  })
})

test.describe('layout', () => {
  test('has landmarks, nav links and contact links', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()

    const nav = page.getByRole('navigation', { name: 'Main' })
    await expect(nav.getByRole('link', { name: 'Projects' })).toHaveAttribute('href', '/projects/')
    await expect(nav.getByRole('link', { name: 'Resume' })).toHaveAttribute('href', '/resume/')

    const footer = page.getByRole('contentinfo')
    await expect(footer.getByRole('link', { name: 'Email' })).toHaveAttribute('href', /^mailto:/)
    await expect(footer.getByRole('link', { name: 'LinkedIn' })).toBeVisible()
    await expect(footer.getByRole('link', { name: 'GitHub' })).toBeVisible()
  })

  test('first Tab shows the skip link, which moves to main content', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Skip to content' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()

    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#main$/)
  })

  test('loads and toggles without console errors or hydration warnings', async ({ page }) => {
    const problems: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'error' || msg.type() === 'warning') problems.push(msg.text())
    })
    page.on('pageerror', err => problems.push(err.message))

    await page.goto('/')
    await page.getByRole('button', { name: 'Toggle dark mode' }).click()
    await page.reload()
    await page.waitForLoadState('networkidle')

    expect(problems).toEqual([])
  })
})
