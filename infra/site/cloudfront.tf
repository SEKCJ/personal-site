resource "aws_cloudfront_origin_access_control" "site" {
  name                              = "${var.domain_name}-site"
  description                       = "CloudFront access to the private site bucket"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_function" "viewer_request" {
  name    = "${replace(var.domain_name, ".", "-")}-viewer-request"
  runtime = "cloudfront-js-2.0"
  comment = "www to apex redirect, trailing-slash redirect, directory index rewrite"
  publish = true
  code    = file("${path.module}/functions/viewer-request.js")
}

# Edge caching follows the Cache-Control headers set at upload (step 8):
# hashed /_next/static files for a year, HTML and .txt data short in browsers but
# long at the edge, cleared by an invalidation on each deploy. Query strings,
# cookies and headers stay out of the cache key, so Next's ?_rsc= prefetch
# parameter doesn't fragment the cache.
resource "aws_cloudfront_cache_policy" "site" {
  name        = "${replace(var.domain_name, ".", "-")}-static"
  comment     = "Static export: honour origin Cache-Control, no query strings in the key"
  min_ttl     = 0
  default_ttl = 3600
  max_ttl     = 31536000

  parameters_in_cache_key_and_forwarded_to_origin {
    enable_accept_encoding_brotli = true
    enable_accept_encoding_gzip   = true

    cookies_config {
      cookie_behavior = "none"
    }
    headers_config {
      header_behavior = "none"
    }
    query_strings_config {
      query_string_behavior = "none"
    }
  }
}

resource "aws_cloudfront_response_headers_policy" "security" {
  name    = "${replace(var.domain_name, ".", "-")}-security-headers"
  comment = "HSTS, CSP and other security headers"

  security_headers_config {
    strict_transport_security {
      access_control_max_age_sec = 63072000 # 2 years
      include_subdomains         = true
      preload                    = false # opt-in later: hstspreload.org is hard to undo
      override                   = true
    }

    # Single source shared with the smoke tests (e2e/csp.spec.ts)
    content_security_policy {
      content_security_policy = join("; ", compact(split("\n", file("${path.module}/csp.txt"))))
      override                = true
    }

    content_type_options {
      override = true
    }

    frame_options {
      frame_option = "DENY"
      override     = true
    }

    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = true
    }
  }

  custom_headers_config {
    items {
      header   = "Permissions-Policy"
      value    = "camera=(), microphone=(), geolocation=(), payment=()"
      override = true
    }
  }
}

resource "aws_cloudfront_distribution" "site" {
  enabled             = true
  is_ipv6_enabled     = true
  http_version        = "http2and3"
  comment             = var.domain_name
  aliases             = [var.domain_name, "www.${var.domain_name}"]
  price_class         = "PriceClass_100" # North America and Europe edges only
  default_root_object = "index.html"

  origin {
    origin_id                = "site-bucket"
    domain_name              = aws_s3_bucket.site.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  default_cache_behavior {
    target_origin_id           = "site-bucket"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = aws_cloudfront_cache_policy.site.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.viewer_request.arn
    }
  }

  # Missing paths get the exported 404 page with a real 404 status
  custom_error_response {
    error_code            = 404
    response_code         = 404
    response_page_path    = "/404.html"
    error_caching_min_ttl = 60
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.site.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }
}
