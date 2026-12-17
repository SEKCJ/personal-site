# DNS-validated certificate for the apex and www, in us-east-1 for CloudFront
locals {
  certificate_domains = [var.domain_name, "www.${var.domain_name}"]

  # Known only after the certificate exists, so it's used for record values, never for for_each keys
  certificate_validation = {
    for option in aws_acm_certificate.site.domain_validation_options : option.domain_name => option
  }
}

resource "aws_acm_certificate" "site" {
  provider                  = aws.us_east_1
  domain_name               = local.certificate_domains[0]
  subject_alternative_names = slice(local.certificate_domains, 1, length(local.certificate_domains))
  validation_method         = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

# Keyed by the domain names (known at plan time). Keying by
# domain_validation_options fails every plan before the certificate exists
resource "aws_route53_record" "certificate_validation" {
  for_each = toset(local.certificate_domains)

  zone_id         = aws_route53_zone.site.zone_id
  name            = local.certificate_validation[each.key].resource_record_name
  type            = local.certificate_validation[each.key].resource_record_type
  records         = [local.certificate_validation[each.key].resource_record_value]
  ttl             = 300
  allow_overwrite = true
}

# Waits until ACM sees the records, which needs the registrar to point at this
# zone's name servers first (see README: two-phase first apply)
resource "aws_acm_certificate_validation" "site" {
  provider                = aws.us_east_1
  certificate_arn         = aws_acm_certificate.site.arn
  validation_record_fqdns = [for record in aws_route53_record.certificate_validation : record.fqdn]
}
