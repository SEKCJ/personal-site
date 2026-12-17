// The shape of a case study's `export const meta`, and its validation. No
// imports, so the site (src/lib/projects.ts) and the local admin tool
// (scripts/admin/, run by plain Node) share one set of rules.

export type ProjectLink = {
  label: string
  // https:// URL, or a path on this site such as /resume/
  href: string
}

export type ProjectMeta = {
  title: string
  summary: string
  // Generic description only, never a client name: "a banking client"
  client: string
  stack: string[]
  // Lower sorts first on /projects/
  order: number
  // Live app, repo, write-up; optional
  links: ProjectLink[]
}

// Every case study has these sections, in this order (checked by e2e/projects.spec.ts)
export const SECTION_HEADINGS = ['Problem', 'Constraints', 'What I did', 'Result'] as const

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== ''

const isLink = (value: unknown): value is ProjectLink => {
  if (typeof value !== 'object' || value === null) return false
  const { label, href } = value as Record<string, unknown>
  return isText(label) && isText(href) && (href.startsWith('https://') || /^\/(?!\/)/.test(href))
}

export type MetaResult = { ok: true, meta: ProjectMeta } | { ok: false, errors: string[] }

export function validateProjectMeta (raw: unknown): MetaResult {
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, errors: ['missing `export const meta = { ... }`'] }
  }
  const { title, summary, client, stack, order, links = [] } = raw as Record<string, unknown>

  const errors = [
    !isText(title) && 'meta.title must be a non-empty string',
    !isText(summary) && 'meta.summary must be a non-empty string',
    !isText(client) && 'meta.client must be a non-empty string',
    !(Array.isArray(stack) && stack.length > 0 && stack.every(isText)) && 'meta.stack must be a non-empty array of strings',
    !(typeof order === 'number' && Number.isFinite(order)) && 'meta.order must be a number',
    !(Array.isArray(links) && links.every(isLink)) && 'meta.links must be an array of { label, href }, with href starting https:// or /'
  ].filter((error): error is string => typeof error === 'string')

  return errors.length > 0
    ? { ok: false, errors }
    : { ok: true, meta: { title, summary, client, stack, order, links } as ProjectMeta }
}
