import { readdirSync } from 'node:fs'
import path from 'node:path'
import type { MDXContent } from 'mdx/types'
import { contentError } from './content'
import { type ProjectMeta, validateProjectMeta } from './project-meta'

// Runs at build time only (Server Components during `next build`); nothing here ships to the browser.

const PROJECTS_DIR = path.join(process.cwd(), 'content', 'projects')

export type { ProjectLink, ProjectMeta } from './project-meta'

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
  const result = validateProjectMeta(raw)
  if (!result.ok) contentError(`content/projects/${slug}.mdx`, result.errors.join('; '))
  return result.meta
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
