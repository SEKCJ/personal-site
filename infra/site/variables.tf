variable "domain_name" {
  description = "Apex domain the site is served on; www redirects to it."
  type        = string
  default     = "caesarjr.com"
}

variable "region" {
  description = "Region for the site bucket and other regional resources."
  type        = string
  default     = "us-east-2"
}

variable "alert_email" {
  description = "Where AWS Budgets sends cost alerts."
  type        = string

  validation {
    condition     = can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", var.alert_email))
    error_message = "alert_email must be an email address."
  }
}

variable "monthly_budget_usd" {
  description = "Monthly cost alert threshold in USD."
  type        = number
  default     = 5
}

variable "github_repository" {
  description = "GitHub repo allowed to deploy, as owner/name (e.g. SEKCJ/caesarjr.com)."
  type        = string

  validation {
    condition     = can(regex("^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$", var.github_repository))
    error_message = "github_repository must look like owner/name."
  }
}

variable "github_repository_ids" {
  description = "Numeric GitHub IDs of the owner and the repo, for repos that use immutable OIDC subjects (see oidc.tf). null = the classic owner/name subject."
  type = object({
    owner      = number
    repository = number
  })
  default = null
}

variable "github_branch" {
  description = "Only workflow runs on this branch can assume the deploy role."
  type        = string
  default     = "main"
}

variable "email_forwarding" {
  description = "Publish the MX and SPF records that route mail for the domain to ImprovMX."
  type        = bool
  default     = true
}
