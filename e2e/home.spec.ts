import { expect, test } from '@playwright/test'

test.describe('home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('shows the headline as the only h1', async ({ page }) => {
    const h1 = page.getByRole('heading', { level: 1 })
    await expect(h1).toHaveCount(1)
    await expect(h1).toHaveText('Platform Engineer | AWS, Terraform, Release Engineering & Reliability')
  })

  test('links to projects and resume', async ({ page }) => {
    const main = page.getByRole('main')
    await expect(main.getByRole('link', { name: 'View projects' })).toHaveAttribute('href', '/projects/')
    await expect(main.getByRole('link', { name: 'Read my resume' })).toHaveAttribute('href', '/resume/')
  })

  test('call-to-action opens the projects page', async ({ page }) => {
    await page.getByRole('main').getByRole('link', { name: 'View projects' }).click()
    await expect(page).toHaveURL(/\/projects\/$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Projects')
  })

  test('shows contact links in the page body', async ({ page }) => {
    const main = page.getByRole('main')
    await expect(main.getByRole('link', { name: 'Email' })).toHaveAttribute('href', /^mailto:/)
    await expect(main.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', /linkedin\.com/)
    await expect(main.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', /github\.com/)
  })
})
