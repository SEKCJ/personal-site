# Personal site

Caesar Juarez Jr.'s personal site. Static Next.js export served from S3 + CloudFront, infrastructure in Terraform, deployed by GitHub Actions over OIDC.

## Requirements

- Node 26 (`.nvmrc`; `fnm use`)
- For smoke tests, once: `npx playwright install chromium` and `sudo env "PATH=$PATH" npx playwright install-deps chromium` (sudo drops fnm's PATH)

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install from the lockfile |
| `npm run dev` | Dev server on http://localhost:5112 |
| `npm run lint` | ESLint: Next.js rules + neostandard + a no-loops rule, zero warnings allowed |
| `npm run typecheck` | Generate Next route types, then `tsc --noEmit` |
| `npm run build` | Static export to `out/` |
| `npm run test:e2e` | Playwright smoke tests against `out/` (run `build` first) |

There is no `npm start`: with `output: 'export'` there is no Next server in production, only files in `out/`.

## Layout

```
src/app/        App Router: folders are routes, layout.tsx wraps, page.tsx renders
src/components/ Shared UI (header, footer, theme toggle)
src/lib/        Site config and helpers
e2e/            Playwright smoke tests
infra/          Terraform (later step)
```
