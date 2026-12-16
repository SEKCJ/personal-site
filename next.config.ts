import createMDX from '@next/mdx'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Static HTML export to out/; no Node server at runtime (S3 + CloudFront)
  output: 'export',
  // /projects/ -> out/projects/index.html, so S3 keys line up with directory URLs
  trailingSlash: true,
  // The image optimizer needs a server; serve images as-is
  images: { unoptimized: true },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css'
      }
    }
  }
}

// Compiles .mdx imports at build time. MDX files are imported by pages, not used
// as routes, so pageExtensions stays at the default.
const withMDX = createMDX()

export default withMDX(nextConfig)
