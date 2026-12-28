"use client";

import * as React from "react";

/**
 * The contact form.
 *
 * It posts to the site's own Worker, which stores the message in D1 and
 * answers with what it did. The status line says plainly whether the message
 * was stored; the visitor never sees a raw API answer.
 */
export default function ContactForm() {
  const [status, setStatus] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    if (!message) {
      setStatus("Write your message first, then send it.");
      return;
    }

    setBusy(true);
    setStatus("Sending your message…");
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, message })
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; message?: string }
        | null;
      if (response.ok && payload?.ok) {
        setStatus("Your message was stored. We read every one and reply by email.");
        form.reset();
      } else {
        setStatus(
          payload?.message ??
            "Your message was not stored. Try again in a moment, or check your connection."
        );
      }
    } catch {
      setStatus("Your message was not stored. Try again in a moment, or check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="ss-contact-form" data-shipsite-contact onSubmit={onSubmit} noValidate>
      <div className="ss-field">
        <label className="ss-label" htmlFor="contact-email">
          Your email
        </label>
        <input
          className="ss-input"
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
        />
        <p className="ss-hint">Only so we can reply to you. It is never shared.</p>
      </div>

      <div className="ss-field">
        <label className="ss-label" htmlFor="contact-message">
          Your message
        </label>
        <textarea
          className="ss-textarea"
          id="contact-message"
          name="message"
          rows={7}
          placeholder="Tell us what is wrong or what you need."
        />
      </div>

      <button className="ss-button ss-button-primary" type="submit" aria-busy={busy}>
        {busy ? "Sending…" : "Send message"}
      </button>

      <p className="ss-status" data-shipsite-status role="status" aria-live="polite">
        {status}
      </p>
    </form>
  );
}
