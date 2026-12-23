"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    const confirmation = String(form.get("confirmPassword"));

    if (password.length < 8) {
      setError("Your new password must be at least 8 characters.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await createClient().auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setUpdated(true);
    } catch {
      setError("Unable to update your password. The recovery link may have expired; request a new one.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-login">
      <section className="login-card">
        <p className="eyebrow">SECURE ADMIN ACCESS</p>
        <h1>Choose a new password</h1>
        {updated ? (
          <>
            <p className="form-status" role="status">Your password has been updated.</p>
            <Link className="login-primary-link" href="/admin">Continue to admin</Link>
          </>
        ) : (
          <form onSubmit={submit} className="login-card-form">
            <label>New password<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
            <label>Confirm new password<input name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" disabled={loading}>{loading ? "Updating password..." : "Update password"}</button>
          </form>
        )}
      </section>
    </main>
  );
}
