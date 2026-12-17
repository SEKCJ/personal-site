import { readdirSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// Same source of truth as the build: one case study per .mdx file
const slugs = readdirSync('content/projects')
  .filter(file => file.endsWith('.mdx'))
  .map(file => file.replace(/\.mdx$/, ''))

const SECTIONS = ['Problem', 'Constraints', 'What I did', 'Result']

test.describe('projects list', () => {
  test('has one card per case study, each linking to its page', async ({ page }) => {
    await page.goto('/projects/')
    const cards = page.getByRole('main').getByRole('article')
    await expect(cards).toHaveCount(slugs.length)

    const hrefs = await cards.getByRole('link').evaluateAll(links =>
      links.map(link => link.getAttribute('href'))
    )
    expect(hrefs.toSorted()).toEqual(slugs.map(slug => `/projects/${slug}/`).toSorted())
  })

  test('clicking anywhere on a card opens the case study', async ({ page }) => {
    await page.goto('/projects/')
    const card = page.getByRole('main').getByRole('article').first()
    const href = await card.getByRole('link').getAttribute('href')
    // Tap the summary text's position, like a finger would. locator.click() refuses
    // here because the link's overlay covers the text, which is the point.
    const box = await card.locator('p').last().boundingBox()
    if (!box) throw new Error('summary not rendered')
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await expect(page).toHaveURL(new RegExp(`${href}$`))
  })
})

test.describe('case study pages', () => {
  slugs.map(slug => test(`${slug}: loads directly with all sections and the diagram`, async ({ page }) => {
    // Direct load = refreshing a deep link
    await page.goto(`/projects/${slug}/`)

    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText(SECTIONS)

    const diagram = page.getByRole('main').getByRole('img')
    await expect(diagram).toHaveAttribute('alt', /\S/)
    await diagram.scrollIntoViewIfNeeded()
    // naturalWidth is 0 if the image file failed to load
    await expect.poll(() => diagram.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Projects' }))
      .toHaveAttribute('aria-current', 'page')
  }))

  test('back link returns to the list', async ({ page }) => {
    await page.goto(`/projects/${slugs[0]}/`)
    await page.getByRole('link', { name: '← All projects' }).click()
    await expect(page).toHaveURL(/\/projects\/$/)
  })
})

test.describe('case study links', () => {
  test('external links open the right https URL without passing the opener', async ({ page }) => {
    await page.goto('/projects/webhook-engine-rebuild/')
    const link = page.getByRole('list', { name: 'Project links' }).getByRole('link', { name: /butler-aws on npm/ })
    await expect(link).toHaveAttribute('href', 'https://www.npmjs.com/package/@jweb-development/butler-aws')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  test('links to other pages on the site navigate there', async ({ page }) => {
    await page.goto('/projects/vulnerability-management-sbom/')
    await page.getByRole('list', { name: 'Project links' }).getByRole('link', { name: 'Ops Intelligence Console' }).click()
    await expect(page).toHaveURL(/\/projects\/ops-intelligence-console\/$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ops Intelligence Console')
  })

  test('case studies without links show no link list', async ({ page }) => {
    await page.goto('/projects/mobile-app-launch/')
    await expect(page.getByRole('list', { name: 'Project links' })).toHaveCount(0)
  })
})
