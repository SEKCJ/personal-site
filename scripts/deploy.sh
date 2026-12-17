#!/usr/bin/env bash
# Publishes out/ to the site bucket with cache headers, then refreshes CloudFront.
# Used by .github/workflows/deploy.yml; runnable by hand with the same env vars
# and AWS credentials for the deploy role.
#
#   AWS_SITE_BUCKET=... AWS_CLOUDFRONT_DISTRIBUTION_ID=... scripts/deploy.sh
set -euo pipefail

: "${AWS_SITE_BUCKET:?AWS_SITE_BUCKET is required}"
: "${AWS_CLOUDFRONT_DISTRIBUTION_ID:?AWS_CLOUDFRONT_DISTRIBUTION_ID is required}"
OUT_DIR="${OUT_DIR:-out}"

[ -f "$OUT_DIR/index.html" ] || { echo "No $OUT_DIR/index.html; run npm run build first" >&2; exit 1; }

# 1. Hashed assets first, cached for a year: their names change when their content
#    does. Uploading them before the HTML means new pages never reference files
#    that aren't there yet.
aws s3 sync "$OUT_DIR/_next/static" "s3://$AWS_SITE_BUCKET/_next/static" \
  --cache-control "public, max-age=31536000, immutable" \
  --only-show-errors

# 2. Everything else (HTML, Next's .txt page data, images, PDF, sitemap):
#    browsers revalidate every time; CloudFront keeps a copy until the
#    invalidation below. --delete removes pages that no longer exist; old hashed
#    assets are kept (excluded) so visitors mid-session don't hit missing files.
aws s3 sync "$OUT_DIR" "s3://$AWS_SITE_BUCKET" \
  --exclude "_next/static/*" \
  --cache-control "public, max-age=0, s-maxage=31536000, must-revalidate" \
  --delete \
  --only-show-errors

# 3. Clear CloudFront's copies. A wildcard counts as one path (1,000 free a month)
#    and also covers the .txt files Next fetches during client navigation.
invalidation_id=$(aws cloudfront create-invalidation \
  --distribution-id "$AWS_CLOUDFRONT_DISTRIBUTION_ID" \
  --paths "/*" \
  --query Invalidation.Id --output text)
echo "Invalidation $invalidation_id created; waiting for it to finish"
aws cloudfront wait invalidation-completed \
  --distribution-id "$AWS_CLOUDFRONT_DISTRIBUTION_ID" \
  --id "$invalidation_id"
echo "Deployed"
