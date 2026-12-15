# Personal site

Caesar Juarez Jr.'s personal site. Static Next.js export served from S3 + CloudFront, infrastructure in Terraform, deployed by GitHub Actions over OIDC.

## Requirements

- Node 26 (`.nvmrc`; `fnm use`)

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install from the lockfile |
| `npm run dev` | Dev server on http://localhost:5112 |
| `npm run lint` | ESLint: Next.js rules + neostandard + a no-loops rule, zero warnings allowed |
| `npm run typecheck` | Generate Next route types, then `tsc --noEmit` |
| `npm run build` | Static export to `out/` |

There is no `npm start`: with `output: 'export'` there is no Next server in production, only files in `out/`.

## Layout

```
src/app/        App Router: folders are routes, layout.tsx wraps, page.tsx renders
infra/          Terraform (later step)
```
