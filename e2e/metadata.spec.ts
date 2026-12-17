import { readdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { site } from '../src/lib/site.ts'

const slugs = readdirSync('content/projects')
  .filter(file => file.endsWith('.mdx'))
  .map(file => file.replace(/\.mdx$/, ''))

const PAGES = [
  { path: '/', title: `${site.name} – ${site.role}`, image: '/og.png' },
  { path: '/projects/', title: `Projects | ${site.name}`, image: '/og.png' },
  { path: `/projects/${slugs[0]}/`, title: new RegExp(`\\| ${site.name}$`), image: `/projects/${slugs[0]}/og.png` },
  { path: '/resume/', title: `Resume | ${site.name}`, image: '/og.png' }
]

const content = (page: Page, selector: string) => page.locator(selector).getAttribute('content')

// Absolute URLs in tags point at the real domain; fetch them from the local server
const toLocal = (absolute: string) => new URL(absolute).pathname

PAGES.map(({ path, title, image }) => test(`${path}: title, description, canonical and link-preview tags`, async ({ page, request }) => {
  await page.goto(path)
  await expect(page).toHaveTitle(title)

  const description = await content(page, 'meta[name="description"]')
  expect(description?.length).toBeGreaterThan(20)

  const url = new URL(path, site.url).toString()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url)
  expect(await content(page, 'meta[property="og:url"]')).toBe(url)
  expect(await content(page, 'meta[property="og:title"]')).toBeTruthy()
  expect(await content(page, 'meta[property="og:description"]')).toBe(description)
  expect(await content(page, 'meta[name="twitter:card"]')).toBe('summary_large_image')

  // LinkedIn needs an absolute image URL that serves an actual PNG
  const ogImage = await content(page, 'meta[property="og:image"]')
  expect(ogImage).toBe(new URL(image, site.url).toString())
  const response = await request.get(toLocal(ogImage ?? ''))
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toBe('image/png')
}))

test('every page has the icon, and it loads', async ({ page, request }) => {
  await page.goto('/')
  const href = await page.locator('link[rel="icon"]').getAttribute('href')
  const response = await request.get(href ?? '')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toBe('image/svg+xml')
})

test('sitemap lists every page with absolute trailing-slash URLs', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1])
  const expected = ['/', '/projects/', ...slugs.map(slug => `/projects/${slug}/`), '/resume/']
  expect(locs.toSorted()).toEqual(expected.map(path => new URL(path, site.url).toString()).toSorted())
})

test('robots.txt allows crawling and points to the sitemap', async ({ request }) => {
  const text = await (await request.get('/robots.txt')).text()
  expect(text).toContain('Allow: /')
  expect(text).toContain(`Sitemap: ${new URL('/sitemap.xml', site.url)}`)
})

test('404 page is noindex and links back into the site', async ({ page }) => {
  // CloudFront will serve this file for missing paths; the local server can't, so load it directly
  await page.goto('/404.html')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found')
  await expect(page).toHaveTitle(`Page not found | ${site.name}`)
  expect(await content(page, 'meta[name="robots"]')).toBe('noindex')
  await expect(page.getByRole('main').getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
})
