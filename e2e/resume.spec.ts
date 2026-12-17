import { expect, test } from '@playwright/test'
import { RESUME_PDF_PATH, site } from '../src/lib/site.ts'

// US-style phone numbers: (205) 555-0100, 205-555-0100, 205.555.0100
const PHONE = /\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/

test.describe('resume page', () => {
  test('shows the name, sections and contact links, but no phone number', async ({ page }) => {
    await page.goto('/resume/')
    const main = page.getByRole('main')

    await expect(main.getByRole('heading', { level: 1 })).toHaveText(site.name)
    await expect(main.getByRole('heading', { level: 2 })).toHaveText(['Summary', 'Skills', 'Experience', 'Education'])
    await expect(main.getByRole('heading', { level: 4 }).first()).toBeVisible()
    await expect(main.getByRole('link', { name: /linkedin\.com/ })).toHaveAttribute('href', site.linkedin)

    // The public resume must never carry a phone number
    expect(await main.innerText()).not.toMatch(PHONE)
  })

  test('links to the generated PDF', async ({ page }) => {
    await page.goto('/resume/')
    await expect(page.getByRole('link', { name: 'Download PDF' })).toHaveAttribute('href', RESUME_PDF_PATH)
  })
})

test.describe('resume PDF', () => {
  test('is a real PDF of at most two pages, titled with the name', async ({ request }) => {
    const response = await request.get(RESUME_PDF_PATH)
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toBe('application/pdf')

    // Chromium writes these header fields uncompressed, so plain-text checks work
    const pdf = (await response.body()).toString('latin1')
    expect(pdf.startsWith('%PDF-')).toBe(true)

    const pages = Number(pdf.match(/\/Count (\d+)/)?.[1])
    expect(pages).toBeGreaterThanOrEqual(1)
    expect(pages).toBeLessThanOrEqual(2)

    // The document title is a literal string, (Resume | ...), when it's plain
    // ASCII, and UTF-16BE hex, <FEFF0043...>, when it has other characters
    const literal = pdf.match(/\/Title \(([^)]*)\)/)?.[1]
    const hex = pdf.match(/\/Title <FEFF([0-9A-F]+)>/)?.[1]
    const title = literal ?? Buffer.from(hex ?? '', 'hex').swap16().toString('utf16le')
    expect(title).toContain(site.name)
  })
})
