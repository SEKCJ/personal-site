terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
  }

  # Partial config: bucket and region come from backend.hcl (gitignored) so the
  # account-specific bucket name stays out of the public repo:
  #   terraform init -backend-config=backend.hcl
  backend "s3" {
    key          = "site/terraform.tfstate"
    encrypt      = true
    use_lockfile = true
  }
}

locals {
  tags = {
    project    = "personal-site"
    managed_by = "terraform"
    stack      = "site"
  }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = local.tags
  }
}

# CloudFront only accepts ACM certificates from us-east-1; used for the cert only
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"

  default_tags {
    tags = local.tags
  }
}
