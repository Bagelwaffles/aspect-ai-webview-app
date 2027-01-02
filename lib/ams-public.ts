export const AMS_PUBLIC_EMAIL = "kimberley@aspectmarketingsolutions.app"
export const AMS_PUBLIC_EMAIL_HREF = `mailto:${AMS_PUBLIC_EMAIL}`
export const AMS_AUDIT_SUBJECT = "Question about the $49 marketing audit"
export const AMS_AUDIT_MAILTO = `mailto:${AMS_PUBLIC_EMAIL}?subject=${encodeURIComponent(AMS_AUDIT_SUBJECT)}`
export const AMS_CONTACT_MAILTO = `mailto:${AMS_PUBLIC_EMAIL}?subject=${encodeURIComponent("AMS inquiry")}`
export const AMS_FOUNDER_NAME = "Kimberley Avers"
export const AMS_FOUNDER_LOCATION = "Edmonton, Kentucky"

export const AMS_PUBLIC_NAV = [
  { href: "/quick-marketing-audit", label: "Audit" },
  { href: "/agents", label: "Agents" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const
