"use client"

import { type FormEvent, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { makeInquiry } from "@/lib/ams-inquiry"
import { AMS_AUDIT_SUBJECT, AMS_PUBLIC_EMAIL } from "@/lib/ams-public"

export function AmsContactForm({ audit = false }: { audit?: boolean }) {
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState("")
  const [draft, setDraft] = useState<ReturnType<typeof makeInquiry> | null>(null)
  const revision = useRef(0)
  const body = useRef<HTMLTextAreaElement>(null)
  const address = useRef<HTMLInputElement>(null)

  // Keep named fields disabled until we can prevent a native form submission.
  useEffect(() => { setReady(true) }, [])

  function clearDraft() {
    revision.current++
    setDraft(null)
    setStatus("")
  }

  async function copy(kind: "address" | "body") {
    const field = kind === "address" ? address.current : body.current
    if (!field) return
    const attempt = ++revision.current
    try {
      await navigator.clipboard.writeText(field.value)
      if (attempt === revision.current) {
        setStatus(kind === "address" ? "Email address copied." : "Message copied. Paste it into your email and press Send.")
      }
    } catch {
      if (attempt !== revision.current) return
      field.focus()
      field.select()
      setStatus("Text selected. Use Copy on your device, then paste it into your email.")
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    revision.current++
    const result = makeInquiry(new FormData(event.currentTarget))
    setDraft(result)
    if (!result.ok) {
      setStatus(result.error)
      return
    }
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    if (submitter?.getAttribute("value") === "manual") {
      setStatus("Copy the message below, paste it into a new email to AMS and press Send.")
      return
    }
    if (!result.mailto) {
      setStatus("This message may be too long for an email link. Copy the full message below into your email and press Send.")
      return
    }
    setStatus("Press Send in your email app. If nothing opened, copy the message below into a new email.")
    window.location.href = result.mailto
  }

  return (
    <div className="ams-contact-form min-w-0">
      <div>
        <Label htmlFor="contact-address">AMS email address</Label>
        <Input ref={address} id="contact-address" readOnly value={AMS_PUBLIC_EMAIL} onFocus={e => e.currentTarget.select()} />
        <Button type="button" variant="outline" className="mt-2 min-h-11" disabled={!ready} onClick={() => copy("address")}>
          Copy email address
        </Button>
      </div>
      <form onSubmit={onSubmit} onChange={clearDraft}>
        <fieldset disabled={!ready} className="grid min-w-0 gap-4">
          <div className="ams-contact-form__grid">
            <div className="min-w-0">
              <Label htmlFor="contact-name">Name</Label>
              <Input id="contact-name" name="name" autoComplete="name" required maxLength={120} />
            </div>
            <div className="min-w-0">
              <Label htmlFor="contact-email">Your reply email</Label>
              <Input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={160} />
            </div>
          </div>
          <div>
            <Label htmlFor="contact-topic">Subject (optional)</Label>
            <Input id="contact-topic" name="topic" maxLength={140} defaultValue={audit ? AMS_AUDIT_SUBJECT : ""} />
          </div>
          <div>
            <Label htmlFor="contact-message">Message</Label>
            <Textarea id="contact-message" name="message" required maxLength={4000} rows={5}
              placeholder="What would you like a customer to do next?" />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" className="min-h-11">Open email draft</Button>
            <Button type="submit" value="manual" variant="outline" className="min-h-11">Prepare for copy</Button>
          </div>
        </fieldset>
      </form>
      <p className="ams-contact-form__status" role="status" aria-live="polite">{status}</p>
      {draft?.ok && (
        <div className="min-w-0 space-y-3 [overflow-wrap:anywhere]">
          <p>To <strong>{AMS_PUBLIC_EMAIL}</strong></p>
          <p>Subject <strong>{draft.subject}</strong></p>
          <Label htmlFor="contact-copy">Your full message</Label>
          <Textarea id="contact-copy" ref={body} readOnly rows={7} value={draft.body} />
          <Button type="button" variant="outline" className="min-h-11" onClick={() => copy("body")}>Copy message</Button>
          <p className="text-sm">AMS receives your inquiry only after you send the email.</p>
        </div>
      )}
    </div>
  )
}
