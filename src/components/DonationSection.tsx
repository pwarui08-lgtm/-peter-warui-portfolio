"use client";

import { useState, type FormEvent } from "react";
import { Heart, X } from "lucide-react";

const suggestedAmounts = [50, 100, 200, 500, 1000];

type Props = {
  stats: { totalMinor: number; supporters: number; acknowledged: string[] } | null;
};

function formatKES(amount: number) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function DonationSection({ stats }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [amount, setAmount] = useState("100");
  const [customAmount, setCustomAmount] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const donationAmount = amount === "custom" ? Number(customAmount) : Number(amount);

  async function submitDonation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!Number.isSafeInteger(donationAmount) || donationAmount < 50 || donationAmount > 1_000_000) {
      setError("Enter a whole amount between KES 50 and KES 1,000,000.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/donations/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: donationAmount,
          fullName,
          email,
          message,
          anonymous,
        }),
      });
      const result: { authorizationUrl?: string; error?: string } = await response.json();
      if (!response.ok || !result.authorizationUrl) {
        throw new Error(result.error ?? "Unable to start checkout. Please try again.");
      }
      window.location.assign(result.authorizationUrl);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "A network error interrupted checkout. Please try again.");
      setLoading(false);
    }
  }

  return (
    <section className="section-shell donation-section" id="donate">
      <div className="donation-panel">
        <div className="donation-copy">
          <p className="eyebrow">05 // Support the work</p>
          <h2>Help keep good ideas growing.</h2>
          <p>
            If my work or projects have been useful to you, you can support what I build next.
            Every contribution is appreciated.
          </p>
          <button className="btn btn-primary" type="button" onClick={() => setIsOpen(true)}>
            <Heart size={17} /> Donate
          </button>
        </div>
        <div className="donation-impact" aria-live="polite">
          {stats ? (
            <>
              <article><span>Verified donations</span><strong>{formatKES(stats.totalMinor / 100)}</strong></article>
              <article><span>Supporters</span><strong>{stats.supporters}</strong></article>
              {stats.acknowledged.length > 0 && (
                <div className="donation-acknowledgements">
                  <span>With thanks to</span>
                  <p>{stats.acknowledged.join(" · ")}</p>
                </div>
              )}
            </>
          ) : (
            <p>Thank you for supporting independent work and future projects.</p>
          )}
          <p className="donation-thanks">Thank you for being part of the journey.</p>
        </div>
      </div>

      {isOpen && (
        <div className="donation-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !loading) setIsOpen(false);
        }}>
          <section className="donation-dialog" role="dialog" aria-modal="true" aria-labelledby="donation-title">
            <button className="donation-close" type="button" aria-label="Close donation form" onClick={() => setIsOpen(false)} disabled={loading}>
              <X size={20} />
            </button>
            <p className="eyebrow">Support my work</p>
            <h2 id="donation-title">Make a donation</h2>
            <p className="donation-dialog-intro">Choose an amount and add your details. You&apos;ll review the total before secure Paystack checkout.</p>
            <form className="donation-form" onSubmit={submitDonation}>
              <fieldset>
                <legend>Choose an amount</legend>
                <div className="donation-amounts">
                  {suggestedAmounts.map((value) => (
                    <label className={amount === String(value) ? "selected" : ""} key={value}>
                      <input type="radio" name="amount-choice" value={value} checked={amount === String(value)} onChange={() => setAmount(String(value))} />
                      KES {value.toLocaleString("en-KE")}
                    </label>
                  ))}
                  <label className={amount === "custom" ? "selected" : ""}>
                    <input type="radio" name="amount-choice" value="custom" checked={amount === "custom"} onChange={() => setAmount("custom")} />
                    Custom
                  </label>
                </div>
                {amount === "custom" && (
                  <label className="donation-field">Custom amount (KES)
                    <input type="number" min="50" max="1000000" step="1" value={customAmount} onChange={(event) => setCustomAmount(event.target.value)} required />
                  </label>
                )}
              </fieldset>
              <div className="donation-fields">
                <label className="donation-field">Full name
                  <input autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} minLength={2} maxLength={100} required />
                </label>
                <label className="donation-field">Email address
                  <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required />
                </label>
              </div>
              <label className="donation-field">Message <span>(optional)</span>
                <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} rows={3} />
              </label>
              <label className="donation-anonymous">
                <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} />
                Keep my donation anonymous on the public portfolio
              </label>
              <div className="donation-summary">
                <span>Donation summary</span>
                <strong>{formatKES(Number.isFinite(donationAmount) ? donationAmount : 0)}</strong>
                <small>{anonymous ? "Your name will not be shown publicly." : "Your name may be shown in public supporter acknowledgements."}</small>
              </div>
              {error && <p className="donation-error" role="alert">{error}</p>}
              <button className="btn btn-primary donation-submit" type="submit" disabled={loading}>
                {loading ? "Connecting to Paystack..." : `Continue to Paystack — ${formatKES(Number.isFinite(donationAmount) ? donationAmount : 0)}`}
              </button>
              <p className="donation-secure">Payments are securely processed by Paystack.</p>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
