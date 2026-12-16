// Prints the built /resume/ page to a PDF in out/, so the web resume and the PDF
// come from one source (content/resume.mdx). Runs after `next build`:
//   node scripts/resume-pdf.ts
// Node runs this TypeScript directly (type stripping); no compile step.

import { readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { RESUME_PDF_PATH } from '../src/lib/site.ts'

const OUT_DIR = path.resolve('out')
// From this project's block in ~/code/PORTS.md
const PORT = 5116

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json'
}

// Maps /resume/ to out/resume/index.html, like S3 + CloudFront will
async function resolveFile (urlPath: string): Promise<string | null> {
  const decoded = decodeURIComponent(urlPath.split('?')[0])
  const candidate = path.join(OUT_DIR, decoded.endsWith('/') ? `${decoded}index.html` : decoded)
  // Refuse paths that escape out/ (e.g. /../)
  if (!candidate.startsWith(OUT_DIR + path.sep)) return null
  const info = await stat(candidate).catch(() => null)
  return info?.isFile() ? candidate : null
}

const server = createServer((req, res) => {
  resolveFile(req.url ?? '/')
    .then(async file => {
      if (!file) {
        res.writeHead(404).end()
        return
      }
      const type = CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream'
      res.writeHead(200, { 'content-type': type }).end(await readFile(file))
    })
    .catch(() => res.writeHead(500).end())
})

await new Promise<void>((resolve, reject) => {
  server.once('error', reject)
  server.listen(PORT, '127.0.0.1', resolve)
})

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  // Print styles: no site header/footer, light colours regardless of saved theme
  await page.emulateMedia({ media: 'print', colorScheme: 'light' })
  const { port } = server.address() as AddressInfo
  const response = await page.goto(`http://127.0.0.1:${port}/resume/`, { waitUntil: 'networkidle' })
  if (!response?.ok()) throw new Error(`GET /resume/ returned ${response?.status()}; run \`next build\` first`)

  const target = path.join(OUT_DIR, RESUME_PDF_PATH)
  // preferCSSPageSize: page size and margins come from @page in globals.css
  await page.pdf({ path: target, preferCSSPageSize: true, printBackground: false })
  console.log(`Resume PDF: ${path.relative(process.cwd(), target)}`)
} finally {
  await browser.close()
  server.close()
}
