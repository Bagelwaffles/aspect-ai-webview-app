"use client"

import { FormEvent, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { AMS_PUBLIC_EMAIL } from "@/lib/ams-public"

export function AmsContactForm() {
  const [status, setStatus] = useState<string | null>(null)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const name = String(data.get("name") ?? "").trim()
    const email = String(data.get("email") ?? "").trim()
    const topic = String(data.get("topic") ?? "").trim()
    const message = String(data.get("message") ?? "").trim()

    if (!name || !email || !message) {
      setStatus("Please add your name, email, and a short message.")
      return
    }

    const subject = topic || "AMS inquiry"
    const body = [`Name: ${name}`, `Email: ${email}`, "", message].join("\n")
    window.location.href = `mailto:${AMS_PUBLIC_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setStatus("Your email app should open with this message. If it does not, write to the address on this page.")
  }

  return (
    <form className="ams-contact-form" onSubmit={onSubmit}>
      <div className="ams-contact-form__grid">
        <div>
          <Label htmlFor="contact-name">Name</Label>
          <Input id="contact-name" name="name" autoComplete="name" required maxLength={120} />
        </div>
        <div>
          <Label htmlFor="contact-email">Email</Label>
          <Input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={160} />
        </div>
      </div>
      <div>
        <Label htmlFor="contact-topic">What can we help with?</Label>
        <Input
          id="contact-topic"
          name="topic"
          maxLength={140}
          placeholder="Book my $49 marketing audit"
        />
      </div>
      <div>
        <Label htmlFor="contact-message">Message</Label>
        <Textarea
          id="contact-message"
          name="message"
          required
          maxLength={4000}
          rows={6}
          placeholder="Tell us about your business and what is not bringing in customers."
        />
      </div>
      <Button type="submit">Send message</Button>
      {status ? (
        <p className="ams-contact-form__status" role="status">
          {status}
        </p>
      ) : null}
    </form>
  )
}
