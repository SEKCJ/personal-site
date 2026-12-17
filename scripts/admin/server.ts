// Local admin for case studies: `npm run admin`, then http://localhost:5115.
// Never deployed and not part of the build. Writes content/projects/<slug>.mdx
// and diagram images under public/projects/<slug>/; run `npm run dev` alongside
// to preview pages as you save. Commit and merge to deploy, as usual.
//
// Local-only by design: binds 127.0.0.1, rejects other Host headers (DNS
// rebinding) and cross-origin requests (other sites in your browser), and only
// writes inside those two folders.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import path from 'node:path'
import { findIssues, findIssuesInSvg, loadBlockedTerms, TERMS_FILE } from '../confidentiality.ts'
import { SLUG_PATTERN, validateProjectMeta } from '../../src/lib/project-meta.ts'
import { site } from '../../src/lib/site.ts'
import { parseProject, type ProjectDraft, serializeProject } from './project-file.ts'

const PORT = Number(process.env.ADMIN_PORT ?? 5115)
// Tests point this at a temporary copy of the repo's content
const ROOT = path.resolve(process.env.ADMIN_ROOT ?? '.')
const PROJECTS_DIR = path.join(ROOT, 'content', 'projects')
const PUBLIC_DIR = path.join(ROOT, 'public')
const UI_DIR = path.join(import.meta.dirname, 'ui')
const DEV_SERVER = 'http://localhost:5112'

const MAX_BODY_BYTES = 4 * 1024 * 1024
const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const IMAGE_TYPES: Record<string, string> = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }
const ALLOWED_HOSTS = [`127.0.0.1:${PORT}`, `localhost:${PORT}`]
const ALLOWED_ORIGINS = ALLOWED_HOSTS.map(host => `http://${host}`)

const blockedTerms = loadBlockedTerms()
const checkOptions = { blockedTerms, allowedEmails: [site.email] }

class HttpError extends Error {
  readonly status: number
  readonly details?: unknown

  constructor (status: number, message: string, details?: unknown) {
    super(message)
    this.status = status
    this.details = details
  }
}

// ---- Content -------------------------------------------------------------

const projectFile = (slug: string) => path.join(PROJECTS_DIR, `${slug}.mdx`)

function assertSlug (slug: unknown): asserts slug is string {
  if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug) || slug.length > 60) {
    throw new HttpError(400, 'Slug must be lowercase letters, numbers and single hyphens (max 60), e.g. queue-migration.')
  }
}

function listProjects () {
  return readdirSync(PROJECTS_DIR)
    .filter(file => file.endsWith('.mdx'))
    .map(file => {
      const slug = file.replace(/\.mdx$/, '')
      const parsed = parseProject(slug, readFileSync(projectFile(slug), 'utf8'))
      return parsed.editable
        ? { slug, title: parsed.draft.meta.title, order: parsed.draft.meta.order, editable: true }
        : { slug, title: slug, order: Number.MAX_SAFE_INTEGER, editable: false, reason: parsed.reason }
    })
    .toSorted((a, b) => a.order - b.order)
}

// Everything the form checks before it allows a save
async function checkDraft (draft: ProjectDraft) {
  const metaResult = validateProjectMeta(draft.meta)
  const errors = metaResult.ok ? [] : [...metaResult.errors]
  if (blockedTerms.length === 0) errors.push(`No blocked terms loaded: create ${TERMS_FILE} (see .confidential-terms.example.txt), then restart the admin.`)

  const singleLine = [draft.meta.title, draft.meta.summary, draft.meta.client, ...draft.meta.stack]
  if (singleLine.some(value => typeof value === 'string' && /\n/.test(value))) errors.push('Title, summary, client and stack entries must be single lines.')
  if (draft.diagram && (!draft.diagram.src || !draft.diagram.alt.trim())) errors.push('A diagram needs an image and alt text (describe it for screen readers).')
  Object.entries(draft.sections)
    .filter(([, text]) => /^#{1,2} /m.test(text))
    .forEach(([heading]) => errors.push(`"${heading}" contains a # or ## heading; use ### inside sections.`))

  // Scan every field even when the draft isn't valid yet, so names show up right away
  if (errors.length > 0) return { errors, issues: findIssues(draftText(draft), checkOptions), mdxError: null, source: '' }

  const source = serializeProject(draft)
  return { errors, issues: findIssues(source, checkOptions), mdxError: await mdxError(source), source }
}

const draftText = (draft: ProjectDraft) => [
  draft.meta.title, draft.meta.summary, draft.meta.client,
  ...(Array.isArray(draft.meta.stack) ? draft.meta.stack : []),
  ...(Array.isArray(draft.meta.links) ? draft.meta.links.flatMap(link => [link?.label, link?.href]) : []),
  ...Object.values(draft.sections),
  draft.diagram?.src, draft.diagram?.alt, draft.diagram?.caption
].filter(value => typeof value === 'string').join('\n')

// Compiles with the same MDX compiler Next uses (installed with @next/mdx), so
// syntax mistakes such as a stray `<` or `{` show here instead of breaking the build
async function mdxError (source: string): Promise<string | null> {
  const { compile } = await import('@mdx-js/mdx')
  try {
    await compile(source)
    return null
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

function toDraft (body: unknown): ProjectDraft {
  const draft = (body as { draft?: ProjectDraft })?.draft
  if (!draft || typeof draft !== 'object' || !draft.meta || !draft.sections) throw new HttpError(400, 'Missing draft.')
  assertSlug(draft.slug)
  return draft
}

async function save (body: unknown) {
  const draft = toDraft(body)
  const isNew = (body as { isNew?: boolean }).isNew === true
  const file = projectFile(draft.slug)

  if (isNew && existsSync(file)) throw new HttpError(409, `content/projects/${draft.slug}.mdx already exists. Pick another slug or open it from the list.`)
  if (!isNew && !existsSync(file)) throw new HttpError(404, 'That case study no longer exists.')
  if (!isNew) {
    const current = parseProject(draft.slug, readFileSync(file, 'utf8'))
    if (!current.editable) throw new HttpError(409, current.reason)
  }

  const result = await checkDraft(draft)
  if (result.errors.length > 0 || result.issues.length > 0 || result.mdxError) {
    throw new HttpError(422, 'Fix the problems listed under Checks before saving.', result)
  }

  writeFileSync(file, result.source)
  return { file: `content/projects/${draft.slug}.mdx`, previewUrl: `${DEV_SERVER}/projects/${draft.slug}/` }
}

// SVGs are served from the site's own origin, so a script inside one would run
// as the site when opened directly. Refuse anything active.
const SVG_ACTIVE_CONTENT = /<script|<foreignObject|\son\w+\s*=|javascript:|<iframe|<embed|<object/i

function upload (body: unknown) {
  const { slug, filename, data } = (body ?? {}) as { slug?: unknown, filename?: unknown, data?: unknown }
  assertSlug(slug)
  if (typeof filename !== 'string' || typeof data !== 'string') throw new HttpError(400, 'Missing file.')

  const extension = path.extname(filename).toLowerCase()
  if (!IMAGE_TYPES[extension]) throw new HttpError(400, 'Diagrams must be .svg, .png, .jpg or .webp.')
  const base = path.basename(filename, path.extname(filename)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'diagram'
  const bytes = Buffer.from(data, 'base64')
  if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) throw new HttpError(400, 'Images must be between 1 byte and 2 MB.')

  if (extension === '.svg') {
    const text = bytes.toString('utf8')
    if (SVG_ACTIVE_CONTENT.test(text)) throw new HttpError(400, 'This SVG contains scripts, event handlers or embedded content. Export it as a plain SVG (or PNG) and try again.')
    const issues = findIssuesInSvg(text, checkOptions)
    if (issues.length > 0) throw new HttpError(422, 'The diagram\'s text has confidential details. Fix the labels and export it again.', { issues })
  }

  const dir = path.join(PUBLIC_DIR, 'projects', slug)
  mkdirSync(dir, { recursive: true })
  writeFileSync(path.join(dir, `${base}${extension}`), bytes)
  const warning = extension === '.svg' ? null : 'Text inside PNG/JPG/WebP images can\'t be checked automatically: make sure no client names are visible.'
  return { src: `/projects/${slug}/${base}${extension}`, warning }
}

// ---- HTTP ----------------------------------------------------------------

const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store'
}

function send (response: ServerResponse, status: number, body: string | Buffer, contentType: string) {
  response.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': contentType })
  response.end(body)
}

const sendJson = (response: ServerResponse, status: number, value: unknown) =>
  send(response, status, JSON.stringify(value), 'application/json; charset=utf-8')

async function readJson (request: IncomingMessage): Promise<unknown> {
  if (!(request.headers['content-type'] ?? '').startsWith('application/json')) throw new HttpError(415, 'Expected JSON.')
  const chunks: Buffer[] = []
  let size = 0
  await new Promise<void>((resolve, reject) => {
    request.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'Request too large.'))
        request.destroy()
      } else {
        chunks.push(chunk)
      }
    })
    request.on('end', () => resolve())
    request.on('error', reject)
  })
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new HttpError(400, 'Invalid JSON.')
  }
}

// Files under public/, so the form can preview uploaded diagrams
function servePublic (response: ServerResponse, urlPath: string) {
  const file = path.resolve(PUBLIC_DIR, `.${decodeURIComponent(urlPath.replace(/^\/public/, ''))}`)
  const type = IMAGE_TYPES[path.extname(file).toLowerCase()]
  if (!file.startsWith(PUBLIC_DIR + path.sep) || !type || !existsSync(file)) return send(response, 404, 'Not found', 'text/plain')
  send(response, 200, readFileSync(file), type)
}

const UI_FILES: Record<string, [string, string]> = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/client.js': ['client.js', 'text/javascript; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8']
}

async function route (request: IncomingMessage, response: ServerResponse) {
  if (!ALLOWED_HOSTS.includes(request.headers.host ?? '')) throw new HttpError(403, 'Unexpected Host header.')
  const url = new URL(request.url ?? '/', `http://${request.headers.host}`)
  const method = request.method ?? 'GET'

  if (method === 'POST') {
    // Browsers send Origin on every POST; a page on another site can't fake it
    if (!ALLOWED_ORIGINS.includes(request.headers.origin ?? '')) throw new HttpError(403, 'Cross-origin request refused.')
    const body = await readJson(request)
    if (url.pathname === '/api/check') return sendJson(response, 200, await checkDraft(toDraft(body)))
    if (url.pathname === '/api/save') return sendJson(response, 200, await save(body))
    if (url.pathname === '/api/upload') return sendJson(response, 200, upload(body))
    throw new HttpError(404, 'Not found.')
  }
  if (method !== 'GET') throw new HttpError(405, 'Method not allowed.')

  const ui = UI_FILES[url.pathname]
  if (ui) return send(response, 200, readFileSync(path.join(UI_DIR, ui[0])), ui[1])
  if (url.pathname.startsWith('/public/')) return servePublic(response, url.pathname)
  if (url.pathname === '/api/projects') return sendJson(response, 200, { projects: listProjects(), termsConfigured: blockedTerms.length > 0 })

  const projectMatch = url.pathname.match(/^\/api\/projects\/([^/]+)$/)
  if (projectMatch) {
    const slug = decodeURIComponent(projectMatch[1])
    assertSlug(slug)
    if (!existsSync(projectFile(slug))) throw new HttpError(404, 'No such case study.')
    return sendJson(response, 200, parseProject(slug, readFileSync(projectFile(slug), 'utf8')))
  }
  throw new HttpError(404, 'Not found.')
}

const server = createServer((request, response) => {
  route(request, response).catch((error: unknown) => {
    if (error instanceof HttpError) return sendJson(response, error.status, { error: error.message, details: error.details })
    console.error(error)
    sendJson(response, 500, { error: 'Unexpected error; see the terminal.' })
  })
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Case study admin: http://localhost:${PORT}  (content: ${path.relative(process.cwd(), PROJECTS_DIR) || PROJECTS_DIR})`)
  if (blockedTerms.length === 0) console.warn('Warning: no blocked terms loaded; create .confidential-terms.txt so client names are caught.')
  console.log(`Preview saved pages with \`npm run dev\` at ${DEV_SERVER}/projects/`)
})
