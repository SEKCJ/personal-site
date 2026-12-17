import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { expect, test } from '@playwright/test'

// Unit tests for the CloudFront Function in infra/site/functions/viewer-request.js.
// Runs the file in a bare V8 context, which is close to (not the same as) the
// CloudFront runtime; after deploy, `aws cloudfront test-function` is the real check.

type Value = { value: string, multiValue?: Array<{ value: string }> }
type CfRequest = { uri: string, headers: Record<string, Value>, querystring: Record<string, Value> }
type CfResponse = { statusCode: number, headers: { location: { value: string } } }
type Handler = (event: { request: CfRequest }) => CfRequest | CfResponse

const source = readFileSync('infra/site/functions/viewer-request.js', 'utf8')
const context = vm.createContext({})
vm.runInContext(source, context)
const handler = context.handler as Handler

const run = (uri: string, host = 'caesarjr.com', querystring: CfRequest['querystring'] = {}) =>
  handler({ request: { uri, headers: { host: { value: host } }, querystring } })

const isRedirect = (result: CfRequest | CfResponse): result is CfResponse => 'statusCode' in result

test.describe('viewer-request CloudFront Function', () => {
  test('rewrites directory URLs to index.html', () => {
    expect(run('/')).toMatchObject({ uri: '/index.html' })
    expect(run('/projects/')).toMatchObject({ uri: '/projects/index.html' })
  })

  test('passes files through unchanged', () => {
    ['/og.png', '/_next/static/chunks/a.js', '/resume/Caesar-Juarez-Jr-Resume.pdf', '/projects/__next._tree.txt']
      .forEach(uri => expect(run(uri)).toMatchObject({ uri }))
  })

  test('redirects paths missing their trailing slash, keeping the query string', () => {
    const result = run('/projects', 'caesarjr.com', { ref: { value: 'linkedin' } })
    expect(isRedirect(result) && result.statusCode).toBe(301)
    expect(isRedirect(result) && result.headers.location.value).toBe('/projects/?ref=linkedin')
  })

  test('redirects www to the apex over https, keeping path and multi-value query', () => {
    const result = run('/resume/', 'www.caesarjr.com', {
      a: { value: '1', multiValue: [{ value: '1' }, { value: '2' }] },
      flag: { value: '' }
    })
    expect(isRedirect(result) && result.statusCode).toBe(301)
    expect(isRedirect(result) && result.headers.location.value).toBe('https://caesarjr.com/resume/?a=1&a=2&flag')
  })

  test('every page in the sitemap maps to a file in out/', () => {
    const xml = readFileSync('out/sitemap.xml', 'utf8')
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname)
    expect(paths.length).toBeGreaterThan(0)
    paths.forEach(pagePath => {
      const result = run(pagePath)
      expect(isRedirect(result)).toBe(false)
      expect(existsSync(path.join('out', (result as CfRequest).uri))).toBe(true)
    })
  })
})
