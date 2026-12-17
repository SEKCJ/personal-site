import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// Loads the built site with the exact Content-Security-Policy CloudFront will
// send (same file Terraform reads), so a policy that breaks the site fails here
// instead of in production.
const csp = readFileSync('infra/site/csp.txt', 'utf8')
  .split('\n')
  .map(line => line.trim())
  .filter(Boolean)
  .join('; ')

const PAGES = ['/', '/projects/', '/resume/', '/404.html']

test.describe('Content-Security-Policy', () => {
  test.beforeEach(async ({ page }) => {
    // Add the header to HTML documents, like the CloudFront response headers policy
    await page.route('**/*', async route => {
      const response = await route.fetch()
      const isHtml = (response.headers()['content-type'] ?? '').includes('text/html')
      await route.fulfill({
        response,
        headers: isHtml ? { ...response.headers(), 'content-security-policy': csp } : response.headers()
      })
    })
  })

  PAGES.map(path => test(`${path} runs without CSP violations`, async ({ page }) => {
    const violations: string[] = []
    page.on('console', msg => {
      if (msg.text().includes('Content Security Policy')) violations.push(msg.text())
    })
    await page.exposeFunction('reportViolation', (detail: string) => violations.push(detail))
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', event => {
        // @ts-expect-error: exposed by page.exposeFunction above
        window.reportViolation(`${event.violatedDirective} blocked ${event.blockedURI}`)
      })
    })

    await page.goto(path, { waitUntil: 'networkidle' })
    // The theme toggle and client navigation exercise the JavaScript that runs after load
    await page.getByRole('button', { name: 'Toggle dark mode' }).click()
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Projects' }).click()
    await page.waitForLoadState('networkidle')

    expect(violations).toEqual([])
  }))

  test('the policy is strict where it can be', () => {
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).not.toContain('*')
  })
})
