# Personal site

Caesar Juarez Jr.'s personal site. Static Next.js export served from S3 + CloudFront, infrastructure in Terraform, deployed by GitHub Actions over OIDC.

## Requirements

- Node 26 (`.nvmrc`; `fnm use`)
- Python 3 (serves `out/` for `npm run preview` and the smoke tests)
- For smoke tests, once: `npx playwright install chromium` and `sudo env "PATH=$PATH" npx playwright install-deps chromium` (sudo drops fnm's PATH)

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install from the lockfile |
| `npm run dev` | Dev server on http://localhost:5112 |
| `npm run lint` | ESLint: Next.js rules + neostandard + a no-loops rule, zero warnings allowed |
| `npm run typecheck` | Generate Next route types, then `tsc --noEmit` |
| `npm run build` | Static export to `out/`, then prints `/resume/` to `out/resume/Caesar-Juarez-Jr-Resume.pdf` (needs the Playwright Chromium) |
| `npm run preview` | Serves the built `out/` on http://localhost:5113, the way S3 + CloudFront will. Use it to check the resume PDF, which only exists after a build |
| `npm run test:e2e` | Playwright smoke tests against `out/` (run `build` first) |

There is no `npm start`: with `output: 'export'` there is no Next server in production, only files in `out/`.

## Layout

```
src/app/        App Router: folders are routes, layout.tsx wraps, page.tsx renders
src/mdx-components.tsx  Styles for Markdown elements, plus <Diagram>, in every .mdx file
content/home.mdx        Home page headline, intro and availability line
content/resume.mdx      Resume: one source for the /resume/ page and the PDF
content/projects/       One .mdx file per case study (meta export + body)
src/components/ Shared UI (header, footer, theme toggle)
src/lib/        Site config and helpers
e2e/            Playwright smoke tests
scripts/        Build helpers (resume-pdf.ts, run by Node directly)
public/         Static files served as-is (diagrams under public/projects/)
infra/          Terraform (later step)
```

## Adding a case study

1. Copy a file in `content/projects/` to `<slug>.mdx`; the file name becomes the URL `/projects/<slug>/`.
2. Fill in `export const meta = { title, summary, client, stack, order }`. The build fails with the file name if a field is missing or the wrong type.
3. Keep the four sections: `## Problem`, `## Constraints`, `## What I did`, `## Result`. The smoke tests check them.
4. Put the diagram SVG in `public/projects/<slug>/` and point `<Diagram src=... alt=... />` at it.
