import type { MDXContent } from 'mdx/types'
import { contentError, isNonEmptyString, isRecord } from './content'

const FILE = 'content/home.mdx'

export type HomeMeta = {
  headline: string
  lookingFor: string
}

export type Home = {
  meta: HomeMeta
  // The intro paragraphs (the MDX body)
  Intro: MDXContent
}

function parseMeta (raw: unknown): HomeMeta {
  if (!isRecord(raw)) return contentError(FILE, 'missing `export const meta = { ... }`')
  const { headline, lookingFor } = raw
  if (!isNonEmptyString(headline)) contentError(FILE, 'meta.headline must be a non-empty string')
  if (!isNonEmptyString(lookingFor)) contentError(FILE, 'meta.lookingFor must be a non-empty string')
  return { headline, lookingFor }
}

export async function getHome (): Promise<Home> {
  const mod: { default: MDXContent, meta?: unknown } = await import('@content/home.mdx')
  return { meta: parseMeta(mod.meta), Intro: mod.default }
}
