// Finds details that must never reach the public site: client, vendor and
// people names (from a private list), contact details, infrastructure
// identifiers and links to unexpected domains. Used by
// e2e/confidentiality.spec.ts (CI) and the local admin tool.
//
// The list of blocked terms is private: publishing it would leak the very names
// it protects. It comes from .confidential-terms.txt (gitignored, one term per
// line) and/or the CONFIDENTIAL_TERMS environment variable (a GitHub secret in CI).
import { existsSync, readFileSync } from 'node:fs'

export const TERMS_FILE = '.confidential-terms.txt'

// Links may only point here (subdomains included); extend as needed
export const ALLOWED_LINK_HOSTS = ['caesarjr.com', 'github.com', 'linkedin.com', 'npmjs.com', 'webhooks.io']

export type Rule = 'blocked-term' | 'email' | 'phone' | 'ip-address' | 'aws-account-id' | 'aws-arn' | 'insecure-link' | 'link-domain'

export type Issue = {
  rule: Rule
  match: string
  line: number
  // Position in the blocked-terms list, so reports can name the term without printing it
  termIndex?: number
}

export type CheckOptions = {
  blockedTerms: readonly string[]
  allowedEmails?: readonly string[]
  allowedLinkHosts?: readonly string[]
}

export function parseTerms (text: string): string[] {
  const terms = text.split('\n')
    .map(line => line.trim())
    .filter(line => line !== '' && !line.startsWith('#'))
  return [...new Set(terms)]
}

export function loadBlockedTerms (): string[] {
  const fromFile = existsSync(TERMS_FILE) ? readFileSync(TERMS_FILE, 'utf8') : ''
  return parseTerms(`${process.env.CONFIDENTIAL_TERMS ?? ''}\n${fromFile}`)
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Whole words only, case-insensitive, and a line break counts as a space
const termPattern = (term: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(term).replace(/\s+/g, '\\s+')}(?![\\p{L}\\p{N}])`, 'giu')

const PATTERNS: Array<{ rule: Rule, pattern: RegExp, keep?: (match: string) => boolean }> = [
  { rule: 'email', pattern: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g },
  { rule: 'phone', pattern: /\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g },
  {
    rule: 'ip-address',
    pattern: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
    keep: match => match.split('.').every(octet => Number(octet) <= 255)
  },
  { rule: 'aws-account-id', pattern: /\b\d{12}\b/g },
  { rule: 'aws-arn', pattern: /\barn:aws[\w-]*:[^\s"'<>)]*/g }
]

const LINK_PATTERN = /\bhttps?:\/\/[^\s"'<>)\]]+/gi

const lineAt = (text: string, index: number) => text.slice(0, index).split('\n').length

const hostAllowed = (host: string, allowed: readonly string[]) =>
  allowed.some(domain => host === domain || host.endsWith(`.${domain}`))

function linkIssue (url: string, allowedHosts: readonly string[]): Rule | null {
  if (url.toLowerCase().startsWith('http://')) return 'insecure-link'
  try {
    return hostAllowed(new URL(url).hostname.toLowerCase(), allowedHosts) ? null : 'link-domain'
  } catch {
    return 'link-domain'
  }
}

export function findIssues (text: string, options: CheckOptions): Issue[] {
  const allowedEmails = (options.allowedEmails ?? []).map(email => email.toLowerCase())
  const allowedHosts = options.allowedLinkHosts ?? ALLOWED_LINK_HOSTS

  const termIssues = options.blockedTerms.flatMap((term, termIndex) =>
    [...text.matchAll(termPattern(term))].map(match => ({
      rule: 'blocked-term' as const, match: match[0], index: match.index, termIndex
    })))

  const patternIssues = PATTERNS.flatMap(({ rule, pattern, keep }) =>
    [...text.matchAll(pattern)]
      .filter(match => !keep || keep(match[0]))
      .filter(match => rule !== 'email' || !allowedEmails.includes(match[0].toLowerCase()))
      .map(match => ({ rule, match: match[0], index: match.index })))

  const linkIssues = [...text.matchAll(LINK_PATTERN)].flatMap(match => {
    const rule = linkIssue(match[0], allowedHosts)
    return rule ? [{ rule, match: match[0], index: match.index }] : []
  })

  return [...termIssues, ...patternIssues, ...linkIssues]
    .sort((a, b) => a.index - b.index)
    .map(({ index, ...issue }) => ({ ...issue, line: lineAt(text, index) }))
}

// SVG diagrams: names and contact details only. Every SVG carries namespace
// URLs (xmlns="http://www.w3.org/..."), and links in an image shown with <img>
// can't be followed, so the link rules don't apply.
export function findIssuesInSvg (svg: string, options: CheckOptions): Issue[] {
  return findIssues(svg, options).filter(issue => issue.rule !== 'insecure-link' && issue.rule !== 'link-domain')
}

// For reports that may end up in public CI logs: never prints a blocked term or
// a full contact detail, only enough to find it
export function describeIssue (file: string, issue: Issue): string {
  const shown = issue.rule === 'blocked-term'
    ? `term #${(issue.termIndex ?? 0) + 1} of the private list`
    : `"${issue.match.slice(0, 3)}…"`
  return `${file}:${issue.line} ${issue.rule}: ${shown}`
}

// Visible text plus attribute values (href, alt, meta content) of a built page.
// Scripts are dropped: they repeat the page's text as data.
export function htmlToCheckableText (html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, tag => ` ${[...tag.matchAll(/="([^"]*)"/g)].map(match => match[1]).join(' ')} `)
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}
