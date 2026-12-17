resource "aws_route53_zone" "site" {
  name    = var.domain_name
  comment = "Personal site; managed by Terraform"
}

locals {
  # Apex and www both alias the distribution; the CloudFront Function redirects www
  site_hostnames = toset([var.domain_name, "www.${var.domain_name}"])
  alias_records = {
    for pair in setproduct(local.site_hostnames, ["A", "AAAA"]) : "${pair[0]}-${pair[1]}" => {
      name = pair[0]
      type = pair[1]
    }
  }
}

resource "aws_route53_record" "site" {
  for_each = local.alias_records

  zone_id = aws_route53_zone.site.zone_id
  name    = each.value.name
  type    = each.value.type

  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}
