import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { describeIssue, findIssues, findIssuesInSvg, htmlToCheckableText, loadBlockedTerms, TERMS_FILE } from '../scripts/confidentiality.ts'
import { site } from '../src/lib/site.ts'

// Fails the build if a client name, contact detail or infrastructure identifier
// reaches the site. Failure messages never print a blocked term, because CI
// logs on a public repo are public.

const blockedTerms = loadBlockedTerms()
const options = { blockedTerms, allowedEmails: [site.email] }

const filesUnder = (dir: string, extension: string) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, encoding: 'utf8' })
      .filter(file => file.endsWith(extension))
      .map(file => path.join(dir, file))
    : []

const report = (files: string[], toText: (source: string) => string, check = findIssues) =>
  files.flatMap(file =>
    check(toText(readFileSync(file, 'utf8')), options).map(issue => describeIssue(file, issue)))

test.describe('confidentiality', () => {
  test('the private list of blocked terms is configured', () => {
    expect(blockedTerms.length, `Add client, vendor and people names to ${TERMS_FILE} (gitignored), or set the CONFIDENTIAL_TERMS secret in CI`)
      .toBeGreaterThan(0)
  })

  test('content/ has no confidential details', () => {
    const files = filesUnder('content', '.mdx')
    expect(files.length).toBeGreaterThan(0)
    expect(report(files, source => source)).toEqual([])
  })

  // Diagram labels are text too. PNG/JPG text can't be read; review those by eye.
  test('SVG diagrams in public/ have no confidential details', () => {
    expect(report(filesUnder('public', '.svg'), source => source, findIssuesInSvg)).toEqual([])
  })

  test('built pages have no confidential details', () => {
    const files = filesUnder('out', '.html')
    expect(files.length).toBeGreaterThan(0)
    expect(report(files, htmlToCheckableText)).toEqual([])
  })
})

test.describe('confidentiality checker', () => {
  const fake = { blockedTerms: ['Acme Bank', 'Zork'], allowedEmails: ['ok@caesarjr.com'] }
  const rulesIn = (text: string) => findIssues(text, fake).map(issue => issue.rule)

  test('flags each kind of leak', () => {
    expect(rulesIn('Built for acme  BANK and ZORK.')).toEqual(['blocked-term', 'blocked-term'])
    expect(rulesIn('Built for Acme\nBank')).toEqual(['blocked-term'])
    expect(rulesIn('mail someone@client.com')).toEqual(['email'])
    expect(rulesIn('call (555) 123-4567')).toEqual(['phone'])
    expect(rulesIn('host 10.0.12.7')).toEqual(['ip-address'])
    expect(rulesIn('account 123456789012')).toEqual(['aws-account-id'])
    expect(rulesIn('role arn:aws:iam::role/deploy')).toEqual(['aws-arn'])
    expect(rulesIn('see http://github.com/x')).toEqual(['insecure-link'])
    expect(rulesIn('see https://app.client-internal.com/login')).toEqual(['link-domain'])
  })

  test('allows what the site legitimately contains', () => {
    expect(rulesIn([
      'Zorkington and acmebank are different words.',
      'Write to ok@caesarjr.com.',
      'Links: https://github.com/SEKCJ, https://www.linkedin.com/in/x/, https://caesarjr.com/resume/',
      'Package @jweb-development/butler-aws, .NET 6 to 10, ~100K messages a day, version 1.2.3.999'
    ].join('\n'))).toEqual([])
  })

  test('reports locations without printing blocked terms or full contact details', () => {
    const [termIssue, emailIssue] = findIssues('line one\nAcme Bank wrote from someone@client.com', fake)
    expect(termIssue.line).toBe(2)
    expect(describeIssue('a.mdx', termIssue)).toBe('a.mdx:2 blocked-term: term #1 of the private list')
    expect(describeIssue('a.mdx', emailIssue)).not.toContain('client.com')
  })

  test('SVGs are checked for names but not their namespace URLs', () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><text>Zork API</text><text>ops@client.com</text></svg>'
    expect(findIssuesInSvg(svg, fake).map(issue => issue.rule)).toEqual(['blocked-term', 'email'])
  })

  test('reads text and attributes from built HTML, but not scripts', () => {
    const text = htmlToCheckableText('<p>Hi &amp; bye</p><a href="https://x.io/">a</a><img alt="Zork diagram"><script>Acme Bank</script>')
    expect(text).toContain('Hi & bye')
    expect(text).toContain('https://x.io/')
    expect(text).toContain('Zork diagram')
    expect(text).not.toContain('Acme')
  })
})
