import { ImageResponse } from 'next/og'
import { site } from './site'

// Shared 1200x630 card for link previews (LinkedIn, Slack). Rendered to PNG at
// build time by next/og; ImageResponse supports a subset of CSS (flexbox only).
export const OG_SIZE = { width: 1200, height: 630 }

type CardProps = {
  eyebrow: string
  title: string
  subtitle?: string
}

export function ogCard ({ eyebrow, title, subtitle }: CardProps): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: '#0a0a0a',
          color: '#fafafa'
        }}
      >
        <div style={{ display: 'flex', fontSize: 30, color: '#a3a3a3' }}>{eyebrow}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
          {subtitle && <div style={{ display: 'flex', fontSize: 32, color: '#d4d4d4', lineHeight: 1.3 }}>{subtitle}</div>}
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#a3a3a3' }}>{site.name} · {site.role}</div>
      </div>
    ),
    OG_SIZE
  )
}
