// Converts between a case-study .mdx file and the admin form's fields.
// The form only models the standard template (meta, four sections, an optional
// diagram at the end of "What I did"). A file edited by hand into another shape
// is reported as not editable rather than rewritten, so nothing is lost.
import vm from 'node:vm'
import { type ProjectMeta, SECTION_HEADINGS, validateProjectMeta } from '../../src/lib/project-meta.ts'

export type SectionHeading = typeof SECTION_HEADINGS[number]

export type DiagramFields = { src: string, alt: string, caption: string }

export type ProjectDraft = {
  slug: string
  meta: ProjectMeta
  sections: Record<SectionHeading, string>
  diagram: DiagramFields | null
}

export type ParseResult =
  | { editable: true, draft: ProjectDraft }
  | { editable: false, reason: string }

const CONFIDENTIALITY_COMMENT = '{/* Confidentiality: no client names, client code, screenshots or data. */}'

const quote = (text: string) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

const unquote = (text: string) => text.replace(/\\(.)/g, '$1')

function serializeMeta (meta: ProjectMeta): string {
  const fields = [
    `  title: ${quote(meta.title)}`,
    `  summary: ${quote(meta.summary)}`,
    `  client: ${quote(meta.client)}`,
    `  stack: [${meta.stack.map(quote).join(', ')}]`,
    `  order: ${meta.order}`,
    ...(meta.links.length > 0
      ? [`  links: [\n${meta.links.map(link => `    { label: ${quote(link.label)}, href: ${quote(link.href)} }`).join(',\n')}\n  ]`]
      : [])
  ]
  return `export const meta = {\n${fields.join(',\n')}\n}`
}

// JSX attribute strings have no escapes (and decode &entities;), so values with
// ' \ or & are written as a JS expression instead: alt={'It\'s'}
const jsxAttribute = (name: string, value: string) =>
  /['\\&]/.test(value) ? `${name}={${quote(value)}}` : `${name}='${value}'`

function serializeDiagram ({ src, alt, caption }: DiagramFields): string {
  const attributes = [jsxAttribute('src', src), jsxAttribute('alt', alt), ...(caption ? [jsxAttribute('caption', caption)] : [])]
  return `<Diagram\n${attributes.map(attribute => `  ${attribute}`).join('\n')}\n/>`
}

export function serializeProject (draft: ProjectDraft): string {
  const sections = SECTION_HEADINGS.flatMap(heading => {
    const body = draft.sections[heading].trim()
    const withDiagram = heading === 'What I did' && draft.diagram
      ? [body, serializeDiagram(draft.diagram)].filter(Boolean).join('\n\n')
      : body
    return [`## ${heading}`, withDiagram]
  })
  return `${[serializeMeta(draft.meta), CONFIDENTIALITY_COMMENT, ...sections].join('\n\n')}\n`
}

const META_PATTERN = /^export const meta = (\{[\s\S]*?\n\})\n/
const DIAGRAM_PATTERN = /\n*<Diagram\s+([\s\S]*?)\/>\s*$/
// name='literal' or name={'escaped JS string'}
const ATTRIBUTE_PATTERN = /(\w+)=(?:'([^']*)'|\{'((?:[^'\\]|\\.)*)'\})/g

function parseDiagram (whatIDid: string): { body: string, diagram: DiagramFields | null } {
  const match = whatIDid.match(DIAGRAM_PATTERN)
  if (!match) return { body: whatIDid, diagram: null }
  const attributes = Object.fromEntries([...match[1].matchAll(ATTRIBUTE_PATTERN)].map(([, name, literal, escaped]) => [name, literal ?? unquote(escaped)]))
  return {
    body: whatIDid.slice(0, match.index).trim(),
    diagram: { src: attributes.src ?? '', alt: attributes.alt ?? '', caption: attributes.caption ?? '' }
  }
}

export function parseProject (slug: string, source: string): ParseResult {
  const text = source.replace(/\r\n/g, '\n')
  const metaMatch = text.match(META_PATTERN)
  if (!metaMatch) return { editable: false, reason: 'No `export const meta = { ... }` block at the top of the file.' }

  // Evaluates the object literal from your own content file (the build runs it too)
  let rawMeta: unknown
  try {
    rawMeta = vm.runInNewContext(`(${metaMatch[1]})`, {}, { timeout: 100 })
  } catch (error) {
    return { editable: false, reason: `meta isn't a plain object literal: ${(error as Error).message}` }
  }
  const metaResult = validateProjectMeta(rawMeta)
  if (!metaResult.ok) return { editable: false, reason: metaResult.errors.join('; ') }

  const body = text.slice(metaMatch[0].length)
  const headings = [...body.matchAll(/^## (.+)$/gm)]
  const names = headings.map(match => match[1].trim())
  if (names.join('|') !== SECTION_HEADINGS.join('|')) {
    return { editable: false, reason: `Sections are ${names.join(', ') || 'missing'}; the form needs exactly ${SECTION_HEADINGS.join(', ')}.` }
  }

  const sectionText = (index: number) =>
    body.slice((headings[index].index ?? 0) + headings[index][0].length, headings[index + 1]?.index ?? body.length).trim()
  const sections = Object.fromEntries(SECTION_HEADINGS.map((heading, index) => [heading, sectionText(index)])) as Record<SectionHeading, string>
  const { body: whatIDid, diagram } = parseDiagram(sections['What I did'])

  const draft: ProjectDraft = { slug, meta: metaResult.meta, sections: { ...sections, 'What I did': whatIDid }, diagram }

  // Anything the form can't represent would be lost on save: refuse instead
  if (serializeProject(draft) !== text) {
    return { editable: false, reason: 'This file has content or formatting outside the form\'s template (text above the first section, or different spacing).' }
  }
  return { editable: true, draft }
}

export const slugify = (title: string) =>
  title.toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')
