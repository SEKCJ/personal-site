terraform {
  # 1.10+ for S3-native state locking (use_lockfile) in infra/site
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
  }

  # No backend block: this stack creates the state bucket, so its own state is
  # local (infra/bootstrap/terraform.tfstate, gitignored). See README.
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      project    = "personal-site"
      managed_by = "terraform"
      stack      = "bootstrap"
    }
  }
}
