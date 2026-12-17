# Personal site

Caesar Juarez Jr.'s personal site: a static Next.js export served from a private S3 bucket through CloudFront, with every AWS resource defined in Terraform and deploys run by GitHub Actions over OIDC (no stored AWS keys).

## Architecture

```mermaid
flowchart LR
  visitor([Visitor]) -->|HTTPS| cf[CloudFront<br/>security headers<br/>viewer-request Function]
  r53[Route 53<br/>caesarjr.com, www] -.->|alias| cf
  acm[ACM certificate<br/>us-east-1] -.-> cf
  cf -->|OAC, signed requests| s3[(S3 site bucket<br/>private, us-east-2)]

  subgraph GitHub Actions
    ci[CI: lint, typecheck,<br/>build, smoke tests] --> deploy[Deploy job]
  end
  deploy -->|OIDC: short-lived role| sts[AWS STS]
  deploy -->|s3 sync + invalidation| s3
  deploy -.-> cf
```

- **Build:** `next build` with `output: 'export'` writes plain files to `out/`; a follow-up script prints the resume page to a PDF. No server runs in production.
- **Serve:** CloudFront reads the private bucket through Origin Access Control. A CloudFront Function redirects `www` to the apex, adds missing trailing slashes, and maps `/path/` to `/path/index.html`. Missing paths return the exported `404.html` with a 404 status.
- **Deploy:** merges to `main` run CI, then the deploy job assumes an IAM role through GitHub OIDC, syncs the tested `out/` artifact to S3 with cache headers, and invalidates CloudFront.
- **Infrastructure:** `infra/` holds two Terraform stacks; `plan` and `apply` are run by hand, never by the pipeline.

## Requirements

- Node 26 (`.nvmrc`; `fnm use`)
- Python 3 (serves `out/` for `npm run preview` and the smoke tests)
- Chromium for Playwright, once per machine: `npx playwright install chromium`, then `sudo env "PATH=$PATH" npx playwright install-deps chromium` for the system libraries (sudo drops fnm's `PATH`). The build needs it too, for the resume PDF.
- Terraform 1.17.3 (`.terraform-version`; tfenv) for `infra/`

## Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Install from the lockfile |
| `npm run dev` | Dev server on http://localhost:5112 |
| `npm run lint` | ESLint: Next.js rules + neostandard + a no-loops rule, zero warnings allowed |
| `npm run typecheck` | Generate Next route types, then `tsc --noEmit` |
| `npm run build` | Static export to `out/`, then prints `/resume/` to `out/resume/Caesar-Juarez-Jr-Resume.pdf` |
| `npm run preview` | Serves the built `out/` on http://localhost:5113, the way S3 + CloudFront will. The resume PDF only exists here, not on the dev server |
| `npm run test:e2e` | Playwright smoke tests against `out/` (run `build` first) |
| `npm run admin` | Local case-study editor on http://localhost:5115 (see Content) |

There is no `npm start`: with `output: 'export'` there is no Next server, only files in `out/`.

## Layout

```
content/home.mdx          Home page headline, intro and availability line
content/resume.mdx        Resume: one source for the /resume/ page and the PDF
content/projects/         One .mdx file per case study (meta export + body)
src/app/                  App Router: folders are routes, layout.tsx wraps, page.tsx renders
src/components/           Shared UI (header, footer, theme toggle, resume blocks)
src/lib/                  Site config (site.ts: name, domain, contact links) and content loaders
src/mdx-components.tsx    Styles for Markdown elements, plus <Diagram>, in every .mdx file
public/                   Static files served as-is (diagrams under public/projects/)
scripts/resume-pdf.ts     Prints the built resume page to PDF (run by Node directly)
scripts/deploy.sh         Syncs out/ to S3 with cache headers and invalidates CloudFront
scripts/admin/            Local case-study editor (npm run admin); never deployed
scripts/confidentiality.ts  Blocked-names and leak checks, shared by the tests and the admin
e2e/                      Playwright smoke tests, plus unit tests for the CloudFront Function
infra/bootstrap/          Terraform: the bucket that stores Terraform state (local state)
infra/site/               Terraform: S3, CloudFront, ACM, Route 53, OIDC deploy role, budget
.github/workflows/        CI on pull requests; deploy on merge to main
```

## Content

All writing lives in `content/` as MDX. Each file has an `export const meta = { ... }` block; loaders in `src/lib/` check it and fail the build with the file name if a field is missing or the wrong type.

**Adding a case study with the admin (recommended)**

Run `npm run admin` and open http://localhost:5115; run `npm run dev` alongside to preview.

- The form covers everything a case study has: title, slug (the URL), summary, a generic client description, stack, order, optional links (live app, repo; shown as buttons on the page), the four sections in Markdown, and an optional diagram upload.
- **Checks run as you type** and Save stays disabled until they pass:
  - the confidentiality check (below)
  - required fields
  - MDX syntax, compiled with the same compiler Next uses, so a stray `<` or `{` shows here instead of breaking the build
- Uploaded SVGs are refused if they contain scripts or event handlers (they're served from the site's own domain), or names from the blocked list. Text inside PNG and JPG images can't be checked: review those by eye.
- Saving writes `content/projects/<slug>.mdx` and `public/projects/<slug>/<image>`; nothing else changes. To publish, commit on a branch and merge as usual.
- The admin is never deployed. It listens on `127.0.0.1` only and refuses requests from other hosts or other sites open in your browser.
- Files edited by hand into a different shape (an extra section, text above the first section) are listed but not opened in the form, so a save can never drop your edits. To delete a case study, delete its `.mdx` file (and its folder under `public/projects/`).

**Adding a case study by hand**

1. Copy a file in `content/projects/` to `<slug>.mdx`; the file name becomes the URL `/projects/<slug>/`.
2. Fill in `meta`: `title`, `summary` (also used for link previews), `client` (a generic description, never a name), `stack`, `order`, and optionally `links: [{ label, href }]` (`https://` or a site path).
3. Keep the four sections: `## Problem`, `## Constraints`, `## What I did`, `## Result`. The smoke tests check them.
4. Put the diagram SVG in `public/projects/<slug>/` and point `<Diagram src=... alt=... />` at it.

**Confidentiality check:** `e2e/confidentiality.spec.ts` scans `content/` and the built pages and fails on:
- any term from a private list of client, vendor and people names
- email addresses other than `site.email`, phone numbers, IP addresses, AWS account IDs and ARNs
- `http://` links, or links to domains outside `ALLOWED_LINK_HOSTS` in `scripts/confidentiality.ts`

The list lives in `.confidential-terms.txt` (gitignored; format in `.confidential-terms.example.txt`) and, for CI, in the `CONFIDENTIAL_TERMS` repository secret (one term per line). Add the same secret under Dependabot secrets. Failure messages give the file, line and rule but never print a blocked term, because CI logs on a public repo are public. The check can't catch details that identify a client without naming it (a state agency plus a date, say); review those by eye.

**Resume:** edit `content/resume.mdx`. The PDF is regenerated on every build and must stay at two pages or fewer (a test checks). The public version never includes a phone number (also tested).

## Metadata and link previews

- Every page builds its tags with `pageMetadata()` in `src/lib/metadata.ts`: title, description, canonical URL, Open Graph and Twitter tags. Next merges `openGraph` shallowly, so pages never set it by hand.
- Preview images (1200×630) are generated at build time by route handlers in `src/app/og.png/` and `src/app/projects/[slug]/og.png/`. The folder names end in `.png` so the export writes real `.png` files, which S3 serves as `image/png`.
- `sitemap.ts` and `robots.ts` build `sitemap.xml` and `robots.txt`; `not-found.tsx` builds `404.html`; `icon.svg` is the favicon.
- Absolute URLs come from `site.url` in `src/lib/site.ts`.

## CI/CD

| Workflow | Runs on | Does |
| --- | --- | --- |
| `ci.yml` | Every pull request; called by `deploy.yml` | `npm ci`, lint, typecheck, build, smoke tests, uploads `out/`; `terraform fmt -check` and `validate` for both stacks |
| `deploy.yml` | Push to `main`, or manual run | Runs CI, then deploys **that run's** `out/` artifact: assume the role through OIDC, `scripts/deploy.sh` |

`scripts/deploy.sh` uploads in an order that never breaks a page mid-deploy:

1. `_next/static/` (hashed file names) with `Cache-Control: public, max-age=31536000, immutable`
2. Everything else with `public, max-age=0, s-maxage=31536000, must-revalidate`: browsers revalidate every time, CloudFront keeps a copy until step 3. `--delete` removes pages that no longer exist.
3. A `/*` invalidation (one path of the 1,000 free each month), then waits for it to finish.

All third-party Actions are pinned to full commit SHAs, with the version in a comment.

**Dependency updates:** Dependabot (`.github/dependabot.yml`) opens weekly PRs for npm, GitHub Actions and the Terraform provider. Minor and patch updates are grouped into one PR per ecosystem; major versions get their own. npm and Actions releases must be a week old before they're proposed (security fixes aren't delayed). CI runs on every Dependabot PR. In the repo settings, also turn on Dependabot alerts, Dependabot security updates, and secret scanning with push protection.

**One-time GitHub setup** (after `terraform apply`), in the repo's *Settings > Secrets and variables > Actions > Secrets*:

| Secret | Value |
| --- | --- |
| `AWS_DEPLOY_ROLE_ARN` | `terraform output -raw deploy_role_arn` |
| `AWS_REGION` | `us-east-2` |
| `AWS_SITE_BUCKET` | `terraform output -raw bucket_name` |
| `AWS_CLOUDFRONT_DISTRIBUTION_ID` | `terraform output -raw distribution_id` |

Plus `CONFIDENTIAL_TERMS`, the contents of your `.confidential-terms.txt` (one term per line), added twice: as an Actions secret and as a *Dependabot* secret, because Dependabot PRs can't read Actions secrets.

The deploy also refuses to run if `src/lib/site.ts` contains a `placeholder` value, so a stand-in contact detail can never go live.

None of them grant access on their own, but they're stored as secrets so the public Actions logs mask them (the role ARN contains the account ID). Only workflow runs on `main` of the repository named in `terraform.tfvars` can assume the role. If the repo uses GitHub's immutable OIDC subjects (`gh api repos/<owner>/<name>/actions/oidc/customization/sub` shows `"use_immutable_subject": true`), also set `github_repository_ids` in `terraform.tfvars` to the two numbers in its `sub_claim_prefix`; otherwise the deploy fails with "Not authorized to perform sts:AssumeRoleWithWebIdentity". The deploy job fails early with a clear message if any are missing.

Recommended: protect `main` (require pull requests and the CI checks to pass), since every merge deploys.

## Infrastructure (Terraform)

Everything AWS lives in `infra/`; nothing is created by hand. The pipeline never runs Terraform.

| Stack | Region | Creates |
| --- | --- | --- |
| `infra/bootstrap` | us-east-2 | State bucket (versioned, encrypted, private, TLS-only). Its own state is local |
| `infra/site` | us-east-2, plus us-east-1 for the certificate | Private site bucket, CloudFront (OAC, HTTPS only, HTTP/2 and 3, `PriceClass_100`, security headers, CloudFront Function, custom 404), ACM certificate for the apex and `www`, Route 53 zone and records (site, email forwarding, DMARC), GitHub OIDC provider and deploy role, $5/month budget alert |

All resources are tagged `project = personal-site`. Expected cost: about $0.50/month for the hosted zone; CloudFront, S3, ACM and Budgets stay within free tiers or cost cents at this traffic. The domain is about $15/year.

### First deploy

You need an AWS profile with admin rights (IAM Identity Center recommended: `aws sso login --profile <profile>`) and MFA on the root user. Run everything below with `export AWS_PROFILE=<profile>`.

1. **State bucket**
   ```bash
   cd infra/bootstrap
   terraform init
   terraform plan
   terraform apply
   terraform output            # state_bucket_name and region for the next step
   ```
   Keep `infra/bootstrap/terraform.tfstate` (gitignored) somewhere safe. Losing it doesn't delete the bucket, but you would have to `terraform import` it to manage it again.
2. **Configure the site stack**
   ```bash
   cd ../site
   cp backend.hcl.example backend.hcl            # bucket and region from step 1
   cp terraform.tfvars.example terraform.tfvars  # alert email, GitHub repo (owner/name)
   terraform init -backend-config=backend.hcl
   ```
3. **Hosted zone first.** The certificate can't validate until the domain points at this zone.
   - **Domain registered in Route 53:** AWS already created a hosted zone for it. Import it instead of creating a second one: `terraform import aws_route53_zone.site <zone-id>`
   - **Domain registered elsewhere:** `terraform apply -target=aws_route53_zone.site`, then set the four `terraform output name_servers` at the registrar. Check with `dig NS caesarjr.com +short`.
4. **Everything else**
   ```bash
   terraform plan
   terraform apply   # waits for ACM DNS validation, then CloudFront (~5-15 min)
   ```
5. **Check the CloudFront Function in the real runtime** (the unit tests use Node, which is close but not identical):
   ```bash
   etag=$(aws cloudfront describe-function --name caesarjr-com-viewer-request --query ETag --output text)
   aws cloudfront test-function --name caesarjr-com-viewer-request --if-match "$etag" --stage LIVE \
     --event-object fileb://<(echo '{"version":"1.0","context":{"eventType":"viewer-request"},"viewer":{"ip":"1.2.3.4"},"request":{"method":"GET","uri":"/projects","headers":{"host":{"value":"www.caesarjr.com"}},"querystring":{},"cookies":{}}}')
   ```
   Expect a 301 to `https://caesarjr.com/projects`.
6. Set the four GitHub secrets (see CI/CD), merge to `main`, and watch the deploy.
7. `terraform plan` should report no changes.

### Email (hello@caesarjr.com)

Mail to the domain is forwarded by [ImprovMX](https://improvmx.com/) (free plan: forwarding only, 1 domain, 25 aliases, 500 emails a day). `infra/site/email.tf` publishes the DNS records; the aliases live in your ImprovMX account, so your real inbox address is never in the repo or in public DNS.

1. After `terraform apply` (the zone must be live at the registrar), create an ImprovMX account, add `caesarjr.com`, and create the alias `hello` → your inbox.
2. Wait for ImprovMX's dashboard to show the MX and SPF records as valid (DNS can take up to 24-48 hours), then send a test email to `hello@caesarjr.com`.
3. Replies: the free plan can't send as `hello@caesarjr.com`, so replies come from your own address. To reply as `hello@`, you'd need ImprovMX's paid SMTP (or SES) plus SPF/DKIM records for that sender, and the DMARC record below would have to stay aligned with them.

| Record | Value | Why |
| --- | --- | --- |
| `MX caesarjr.com` | `10 mx1.improvmx.com`, `20 mx2.improvmx.com` | Routes incoming mail to ImprovMX |
| `TXT caesarjr.com` | `v=spf1 include:spf.improvmx.com ~all` | Lets ImprovMX handle bounces for the domain |
| `TXT _dmarc.caesarjr.com` | `v=DMARC1; p=reject;` | Nothing sends as the domain, so receivers reject spoofed `@caesarjr.com` mail |

Set `email_forwarding = false` in `terraform.tfvars` to drop the MX and SPF records (the DMARC record stays). Route 53 allows one TXT record set per name, so add any future apex TXT values (site verification, another sender's SPF) to `local.apex_txt` in `email.tf`.

### Security headers

`infra/site/csp.txt` is the Content-Security-Policy, one directive per line. Terraform puts it into the CloudFront response headers policy, and `e2e/csp.spec.ts` loads the built site under the same policy, so a change that breaks the site fails the tests. `script-src` and `style-src` allow `'unsafe-inline'` because Next's static export inlines page-data scripts whose content changes every build; hashes would need a Terraform change on every deploy. HSTS is two years with subdomains, without `preload`.

## Launch checklist

- [ ] `npm run lint`, `npm run typecheck`, `npm run build` and `npm run test:e2e` pass with no warnings
- [ ] `https://caesarjr.com` loads; `https://www.caesarjr.com/x` redirects to `https://caesarjr.com/x`
- [ ] Refreshing a deep link (e.g. a case study) works; `/projects` redirects to `/projects/`; an unknown path shows the 404 page with status 404
- [ ] LinkedIn Post Inspector shows the preview for `/` and a case study
- [ ] A merge to `main` deploys; the repo has no AWS keys
- [ ] Lighthouse (mobile) 90+ for performance, accessibility, best practices and SEO
- [ ] `terraform plan` in `infra/site` shows no changes
