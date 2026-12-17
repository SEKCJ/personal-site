import { type ChildProcess, spawn } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { request as httpRequest } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { compile } from '@mdx-js/mdx'
import { expect, test } from '@playwright/test'
import { parseProject, type ProjectDraft, serializeProject, slugify } from '../scripts/admin/project-file.ts'

// The local admin (scripts/admin/). Unit tests for the .mdx round trip, then
// the real server and UI against a temporary copy of content/, on its own port
// so a running `npm run admin` (5115) is never touched.

const PORT = 5117
const ADMIN = `http://127.0.0.1:${PORT}`

test.describe('admin: .mdx round trip', () => {
  test('every case study in content/projects opens in the form without changes', () => {
    readdirSync('content/projects').filter(file => file.endsWith('.mdx')).forEach(file => {
      const source = readFileSync(path.join('content/projects', file), 'utf8')
      const result = parseProject(file.replace(/\.mdx$/, ''), source)
      expect(result.editable ? 'editable' : result.reason, file).toBe('editable')
    })
  })

  test('quotes, backslashes, links and diagrams survive save and reopen', async () => {
    const draft: ProjectDraft = {
      slug: 'tricky',
      meta: {
        title: "Caesar's \\ queue 'rebuild'",
        summary: 'Cut latency, with "quotes".',
        client: 'an internal platform',
        stack: ['Node.js', 'AWS SQS'],
        order: 7,
        links: [{ label: 'Repo', href: 'https://github.com/SEKCJ/x' }, { label: 'Resume', href: '/resume/' }]
      },
      sections: {
        Problem: 'One.\n\n- a\n- b',
        Constraints: 'Two.',
        'What I did': '### Detail\n\nThree.',
        Result: 'Four.'
      },
      diagram: { src: '/projects/tricky/arch.svg', alt: "It's a queue \\ & more", caption: 'Before and after' }
    }
    const source = serializeProject(draft)
    expect(parseProject('tricky', source)).toEqual({ editable: true, draft })
    await expect(compile(source)).resolves.toBeTruthy()

    const noDiagram = { ...draft, diagram: null, meta: { ...draft.meta, links: [] } }
    expect(parseProject('tricky', serializeProject(noDiagram))).toEqual({ editable: true, draft: noDiagram })
  })

  test('hand-edited files are reported, not rewritten', () => {
    const source = readFileSync('content/projects/webhook-engine-rebuild.mdx', 'utf8')
    const withExtraSection = source.replace('## Result', '## Lessons\n\nSomething.\n\n## Result')
    const withIntro = source.replace('## Problem', 'An intro paragraph above the first section.\n\n## Problem')
    expect(parseProject('x', withExtraSection).editable).toBe(false)
    expect(parseProject('x', withIntro).editable).toBe(false)

    // Components inside a section are part of its text: kept exactly as written
    const withComponent = source.replace('## Constraints', '<Callout>Note</Callout>\n\n## Constraints')
    const parsed = parseProject('x', withComponent)
    expect(parsed.editable && serializeProject(parsed.draft)).toBe(withComponent)
  })

  test('slugs come from titles', () => {
    expect(slugify('Webhooks.io routing engine: rebuild!')).toBe('webhooks-io-routing-engine-rebuild')
    expect(slugify('Café déjà vu')).toBe('cafe-deja-vu')
  })
})

test.describe('admin: server and form', () => {
  test.describe.configure({ mode: 'serial' })

  let root: string
  let server: ChildProcess

  test.beforeAll(async () => {
    root = mkdtempSync(path.join(os.tmpdir(), 'site-admin-test-'))
    cpSync('content', path.join(root, 'content'), { recursive: true })
    cpSync('public', path.join(root, 'public'), { recursive: true })
    server = spawn('node', ['scripts/admin/server.ts'], {
      env: { ...process.env, ADMIN_PORT: String(PORT), ADMIN_ROOT: root, CONFIDENTIAL_TERMS: 'Acme Bank' },
      stdio: 'pipe'
    })
    await expect.poll(async () => (await fetch(`${ADMIN}/api/projects`).catch(() => null))?.status, { timeout: 10_000 }).toBe(200)
  })

  test.afterAll(() => {
    server?.kill()
    if (root) rmSync(root, { recursive: true, force: true })
  })

  const projectPath = (slug: string) => path.join(root, 'content', 'projects', `${slug}.mdx`)

  test('creates a case study, blocking confidential names and unsafe diagrams', async ({ page }) => {
    await page.goto(ADMIN)
    await expect(page.getByRole('navigation', { name: 'Case studies' }).getByRole('button')).toHaveCount(1 + readdirSync('content/projects').length)

    await page.getByRole('button', { name: '+ New case study' }).click()
    await page.getByLabel('Title').fill('Queue migration')
    await expect(page.getByLabel(/^Slug/)).toHaveValue('queue-migration')

    await page.getByLabel(/^Summary/).fill('Moved acme bank onto queues.')
    await expect(page.locator('#checks')).toContainText('Confidential name in Summary')
    await expect(page.locator('#check-summary')).toHaveText(/^\d+ problems?: see Checks$/)
    await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled()

    await page.getByLabel(/^Summary/).fill('Moved a batch pipeline onto queues; throughput up 10x.')
    await page.getByLabel(/^Client/).fill('a banking client')
    await page.getByLabel(/^Stack/).fill('Node.js, AWS SQS, Terraform')
    await page.getByLabel(/^Order/).fill('5')
    await page.getByRole('button', { name: '+ Add link' }).click()
    await page.getByLabel('Label', { exact: true }).fill('Repository')
    await page.getByLabel('URL', { exact: true }).fill('https://github.com/SEKCJ/queue-demo')
    await Promise.all(['Problem', 'Constraints', 'What I did', 'Result'].map(heading =>
      page.locator('#sections label', { hasText: heading }).locator('textarea').fill(`${heading} text.`)))

    await page.locator('#diagram-file').setInputFiles({ name: 'arch.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>') })
    await expect(page.locator('#diagram-warning')).toContainText('scripts')
    await page.locator('#diagram-file').setInputFiles({ name: 'Arch Diagram.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><text>Queue</text></svg>') })
    await expect(page.locator('#diagram-src')).toHaveText('/projects/queue-migration/arch-diagram.svg')
    await expect(page.locator('#checks')).toContainText('alt text')
    await page.getByLabel(/^Alt text/).fill('Producers write to SQS; workers on ECS consume it')

    await expect(page.locator('#checks')).toContainText('All checks pass')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.locator('#status')).toContainText('Saved content/projects/queue-migration.mdx')

    const saved = parseProject('queue-migration', readFileSync(projectPath('queue-migration'), 'utf8'))
    expect(saved.editable).toBe(true)
    expect(saved.editable && saved.draft.meta).toMatchObject({ order: 5, stack: ['Node.js', 'AWS SQS', 'Terraform'], links: [{ label: 'Repository', href: 'https://github.com/SEKCJ/queue-demo' }] })
    expect(saved.editable && saved.draft.diagram?.src).toBe('/projects/queue-migration/arch-diagram.svg')
    expect(existsSync(path.join(root, 'public', 'projects', 'queue-migration', 'arch-diagram.svg'))).toBe(true)
    await expect(page.getByRole('button', { name: 'Queue migration' })).toBeVisible()
    await expect(page.getByLabel(/^Slug/)).not.toBeEditable()
  })

  test('edits an existing case study in place', async ({ page }) => {
    await page.goto(ADMIN)
    await page.getByRole('button', { name: 'Webhooks.io routing engine rebuild' }).click()
    await expect(page.getByLabel('Title')).toHaveValue('Webhooks.io routing engine rebuild')
    await page.getByLabel(/^Summary/).fill('Rebuilt a webhook router around SQS queues.')
    await expect(page.locator('#checks')).toContainText('All checks pass')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.locator('#status')).toContainText('Saved')
    expect(readFileSync(projectPath('webhook-engine-rebuild'), 'utf8')).toContain("summary: 'Rebuilt a webhook router around SQS queues.'")
  })

  test('shows hand-edited files without opening them in the form', async ({ page }) => {
    writeFileSync(projectPath('hand-edited'), readFileSync(projectPath('mobile-app-launch'), 'utf8').replace('## Result', '## Extra\n\nx\n\n## Result'))
    await page.goto(ADMIN)
    await page.getByRole('button', { name: 'hand-edited (hand-edited)' }).click()
    await expect(page.locator('#notice')).toContainText('Edit it in your editor')
    await expect(page.locator('#editor')).toBeHidden()
  })

  test('refuses to overwrite an existing file as new, or to save leaks via the API', async ({ request }) => {
    const draft = parseProject('mobile-app-launch', readFileSync(projectPath('mobile-app-launch'), 'utf8'))
    expect(draft.editable).toBe(true)
    if (!draft.editable) return
    const headers = { Origin: ADMIN }

    const duplicate = await request.post(`${ADMIN}/api/save`, { headers, data: { draft: draft.draft, isNew: true } })
    expect(duplicate.status()).toBe(409)

    const leaky = { ...draft.draft, meta: { ...draft.draft.meta, client: 'Acme Bank' } }
    const blocked = await request.post(`${ADMIN}/api/save`, { headers, data: { draft: leaky, isNew: false } })
    expect(blocked.status()).toBe(422)
    expect(readFileSync(projectPath('mobile-app-launch'), 'utf8')).not.toContain('Acme')

    const badSlug = await request.post(`${ADMIN}/api/save`, { headers, data: { draft: { ...draft.draft, slug: '../../package' }, isNew: true } })
    expect(badSlug.status()).toBe(400)
  })

  test('only answers local pages: other Hosts and Origins are refused', async ({ request }) => {
    const status = (headers: Record<string, string>, method = 'GET') => new Promise<number>((resolve, reject) => {
      const req = httpRequest({ host: '127.0.0.1', port: PORT, path: '/api/projects', method, headers }, response => {
        response.resume()
        resolve(response.statusCode ?? 0)
      })
      req.on('error', reject)
      req.end()
    })
    expect(await status({ Host: 'attacker.example' })).toBe(403)
    expect(await status({ Host: `127.0.0.1:${PORT}` })).toBe(200)

    const crossOrigin = await request.post(`${ADMIN}/api/check`, { headers: { Origin: 'https://attacker.example' }, data: {} })
    expect(crossOrigin.status()).toBe(403)
    const noOrigin = await request.post(`${ADMIN}/api/check`, { data: {} })
    expect(noOrigin.status()).toBe(403)
  })
})
