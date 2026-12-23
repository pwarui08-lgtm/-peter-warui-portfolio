"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminLogin() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    const form = new FormData(event.currentTarget);
    try {
      const supabase = createClient();
      const submittedEmail = String(form.get("email")).trim();
      if (mode === "forgot") {
        const redirectTo = new URL(
          "/auth/callback?next=/admin/reset-password",
          window.location.origin,
        ).toString();
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          submittedEmail,
          { redirectTo },
        );
        if (resetError) {
          setError(resetError.message);
          return;
        }
        setNotice("If an account exists for that email, a reset link has been sent. Check your inbox and spam folder.");
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: submittedEmail,
        password: String(form.get("password")),
      });
      if (signInError) {
        setError(signInError.message);
        return;
      }
      router.replace("/admin");
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-login">
      <form onSubmit={submit} className="login-card">
        <p className="eyebrow">SECURE ADMIN ACCESS</p>
        <h1>{mode === "login" ? "Owner Login" : "Reset your password"}</h1>
        <label>Email<input name="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        {mode === "login" ? (
          <>
            <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
            <button type="button" className="login-secondary" onClick={() => {
              const recoveryFailed = new URLSearchParams(window.location.search).get("recovery") === "failed";
              setMode("forgot");
              setError(recoveryFailed ? "That reset link is invalid or expired. Request a new one." : "");
              setNotice("");
            }}>
              Forgot password?
            </button>
          </>
        ) : (
          <p className="login-help">Enter your admin email address and we&apos;ll send a secure recovery link if an account exists.</p>
        )}
        {error && <p className="form-error">{error}</p>}
        {notice && <p className="form-status" role="status">{notice}</p>}
        <button type="submit" disabled={loading}>
          {loading
            ? mode === "login" ? "Authenticating..." : "Sending recovery link..."
            : mode === "login" ? "Sign in" : "Send recovery link"}
        </button>
        {mode === "forgot" && (
          <button type="button" className="login-secondary" onClick={() => { setMode("login"); setError(""); setNotice(""); }}>
            Back to sign in
          </button>
        )}
      </form>
    </main>
  );
}
