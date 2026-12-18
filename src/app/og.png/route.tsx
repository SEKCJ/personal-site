import { ogCard } from '@/lib/og-image'
import { site } from '@/lib/site'

// Route Handler whose folder name ends in .png, so the export writes out/og.png:
// a real file extension means S3 and CloudFront serve it as image/png.
// force-static: rendered once at build time (required by output: 'export').
export const dynamic = 'force-static'

export function GET () {
  return ogCard({
    eyebrow: site.role,
    title: site.name,
    subtitle: 'AWS, Terraform, Release Engineering & Reliability'
  })
}
