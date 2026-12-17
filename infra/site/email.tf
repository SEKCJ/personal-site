# Email forwarding for hello@caesarjr.com (and any other alias) through ImprovMX.
# Terraform manages only the DNS records here. The aliases themselves (hello@ →
# your inbox) live in your ImprovMX account, so the destination address never
# appears in this repo or in public DNS.
#
# Records from ImprovMX's setup guide (checked 2026-12-17):
#   https://improvmx.com/guides/generic-dns-configuration/
#   https://improvmx.com/guides/adding-dmarc-records/
# The free plan forwards only (no sending as @caesarjr.com); see README.

locals {
  forwarding_mx = ["10 mx1.improvmx.com", "20 mx2.improvmx.com"]

  # Route 53 holds one TXT record set per name: any future apex TXT value (site
  # verification, another sender's SPF) must be added to this list, not a new resource
  apex_txt = ["v=spf1 include:spf.improvmx.com ~all"]
}

resource "aws_route53_record" "mx" {
  count = var.email_forwarding ? 1 : 0

  zone_id = aws_route53_zone.site.zone_id
  name    = var.domain_name
  type    = "MX"
  ttl     = 3600
  records = local.forwarding_mx
}

resource "aws_route53_record" "apex_txt" {
  count = var.email_forwarding ? 1 : 0

  zone_id = aws_route53_zone.site.zone_id
  name    = var.domain_name
  type    = "TXT"
  ttl     = 3600
  records = local.apex_txt
}

# Nothing sends mail as this domain, so receivers should reject anything that
# claims to: blocks spoofed "hello@caesarjr.com" phishing. Forwarded mail isn't
# affected (it keeps the original sender's domain and DMARC policy). If you
# later send as @caesarjr.com (ImprovMX SMTP, SES), set up SPF and DKIM for that
# sender first, or its mail will be rejected.
resource "aws_route53_record" "dmarc" {
  zone_id = aws_route53_zone.site.zone_id
  name    = "_dmarc.${var.domain_name}"
  type    = "TXT"
  ttl     = 3600
  records = ["v=DMARC1; p=reject;"]
}
