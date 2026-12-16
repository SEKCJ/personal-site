import { readdirSync } from 'node:fs'
import path from 'node:path'
import type { MDXContent } from 'mdx/types'
import { contentError, isNonEmptyString, isRecord } from './content'

// Runs at build time only (Server Components during `next build`); nothing here ships to the browser.

const PROJECTS_DIR = path.join(process.cwd(), 'content', 'projects')

export type ProjectMeta = {
  title: string
  summary: string
  // Generic description only, never a client name: "a banking client"
  client: string
  stack: string[]
  // Lower sorts first on /projects/
  order: number
}

export type Project = {
  slug: string
  meta: ProjectMeta
  Content: MDXContent
}

export function getProjectSlugs (): string[] {
  return readdirSync(PROJECTS_DIR)
    .filter(file => file.endsWith('.mdx'))
    .map(file => file.replace(/\.mdx$/, ''))
}

function parseMeta (slug: string, raw: unknown): ProjectMeta {
  const file = `content/projects/${slug}.mdx`
  if (!isRecord(raw)) return contentError(file, 'missing `export const meta = { ... }`')

  const { title, summary, client, stack, order } = raw
  if (!isNonEmptyString(title)) contentError(file, 'meta.title must be a non-empty string')
  if (!isNonEmptyString(summary)) contentError(file, 'meta.summary must be a non-empty string')
  if (!isNonEmptyString(client)) contentError(file, 'meta.client must be a non-empty string')
  if (!Array.isArray(stack) || stack.length === 0 || !stack.every(isNonEmptyString)) {
    contentError(file, 'meta.stack must be a non-empty array of strings')
  }
  if (typeof order !== 'number' || !Number.isFinite(order)) contentError(file, 'meta.order must be a number')

  return { title, summary, client, stack, order }
}

export async function getProject (slug: string): Promise<Project> {
  // The template literal tells the bundler to compile every .mdx in content/projects/
  const mod: { default: MDXContent, meta?: unknown } = await import(`@content/projects/${slug}.mdx`)
  return { slug, meta: parseMeta(slug, mod.meta), Content: mod.default }
}

export async function getProjects (): Promise<Project[]> {
  const projects = await Promise.all(getProjectSlugs().map(getProject))
  return projects.toSorted((a, b) => a.meta.order - b.meta.order)
}
