import { AMS_PUBLIC_EMAIL } from "./ams-public"

// Mail handlers vary in how much of a URL they preserve. Keep a complete plain-text copy.
const DRAFT_URL_LIMIT = 1800

export function makeInquiry(data: FormData) {
  const value = (key: string) => {
    const entry = data.get(key)
    return typeof entry === "string" ? entry.trim() : ""
  }
  const name = value("name")
  const email = value("email")
  const topic = value("topic")
  const message = value("message")
  if (!name || !email || !message) {
    return { ok: false, error: "Add your name, email and a message." } as const
  }
  if (name.length > 120 || email.length > 160 || topic.length > 140 || message.length > 4000) {
    return { ok: false, error: "Shorten your entry or use the email address above." } as const
  }
  if (!/^[^@\s]+@[^@\s]+$/.test(email)) {
    return { ok: false, error: "Check your reply email address." } as const
  }
  if (/[\r\n]/.test(name + topic)) {
    return { ok: false, error: "Use one line for your name and one for the subject." } as const
  }
  const subject = topic || "AMS inquiry"
  const body = ["Name: " + name, "Reply email: " + email, "", message.replace(/\r\n?|\n/g, "\r\n")].join("\r\n")
  // FormData converts text to Unicode scalar strings, including incomplete UTF-16 input.
  const url = "mailto:" + AMS_PUBLIC_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body)
  return { ok: true, subject, body, mailto: url.length <= DRAFT_URL_LIMIT ? url : null } as const
}
