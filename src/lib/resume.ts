import type { MDXContent } from 'mdx/types'
import { contentError, isNonEmptyString, isRecord } from './content'

const FILE = 'content/resume.mdx'

export type ResumeMeta = {
  tagline: string
}

export type Resume = {
  meta: ResumeMeta
  Body: MDXContent
}

function parseMeta (raw: unknown): ResumeMeta {
  if (!isRecord(raw)) return contentError(FILE, 'missing `export const meta = { ... }`')
  const { tagline } = raw
  if (!isNonEmptyString(tagline)) contentError(FILE, 'meta.tagline must be a non-empty string')
  return { tagline }
}

export async function getResume (): Promise<Resume> {
  const mod: { default: MDXContent, meta?: unknown } = await import('@content/resume.mdx')
  return { meta: parseMeta(mod.meta), Body: mod.default }
}
