output "name_servers" {
  description = "Set these at the domain registrar (step 1 of the first apply)."
  value       = aws_route53_zone.site.name_servers
}

output "bucket_name" {
  description = "Site bucket; GitHub Actions syncs out/ here."
  value       = aws_s3_bucket.site.bucket
}

output "distribution_id" {
  description = "For cache invalidations after each deploy."
  value       = aws_cloudfront_distribution.site.id
}

output "deploy_role_arn" {
  description = "GitHub Actions assumes this role through OIDC."
  value       = aws_iam_role.deploy.arn
}

output "site_url" {
  value = "https://${var.domain_name}/"
}
