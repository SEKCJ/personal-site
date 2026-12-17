output "state_bucket_name" {
  description = "Put this in infra/site/backend.hcl as `bucket`."
  value       = aws_s3_bucket.state.bucket
}

output "region" {
  description = "Put this in infra/site/backend.hcl as `region`."
  value       = var.region
}
