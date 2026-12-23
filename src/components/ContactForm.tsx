"use client";

import { useState } from "react";

export default function ContactForm() {
  const [status, setStatus] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("Sending...");
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      setStatus(response.ok ? "Message sent successfully." : data.error || "Unable to send message.");
      if (response.ok) form.reset();
    } catch {
      setStatus("Unable to send your message right now. Please try again later.");
    }
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <input name="company" tabIndex={-1} autoComplete="off" className="honeypot" aria-hidden="true" />
      <div className="form-row"><label>Full name<input name="fullName" required maxLength={100} /></label><label>Email<input name="email" type="email" required /></label></div>
      <label>Subject<input name="subject" required maxLength={200} /></label>
      <label>Message<textarea name="message" required minLength={10} maxLength={5000} /></label>
      <button type="submit">Send message</button>
      {status && <p className="form-status">{status}</p>}
    </form>
  );
}
