import Link from "next/link";
import { verifyDonation } from "@/lib/paystack";
import { prisma } from "@/lib/prisma";

type Props = {
  searchParams: Promise<{ reference?: string | string[] }>;
};

export const dynamic = "force-dynamic";

export default async function DonationVerificationPage({ searchParams }: Props) {
  const params = await searchParams;
  const reference = typeof params.reference === "string" ? params.reference : "";
  let status: "SUCCESS" | "FAILED" | "ABANDONED" | "PENDING" | "UNKNOWN" = "UNKNOWN";

  if (reference && reference.length <= 100) {
    try {
      const result = await verifyDonation(reference);
      if (result.found) status = result.donation.status;
    } catch (error) {
      console.error("Unable to verify donation after checkout.", error);
      const donation = await prisma.donation.findUnique({ where: { reference } }).catch(() => null);
      if (donation) status = donation.status;
    }
  }

  const content = {
    SUCCESS: { title: "Thank you for your support!", message: "Your payment has been verified successfully." },
    FAILED: { title: "Payment was not completed", message: "Paystack could not complete this transaction. You can try donating again." },
    ABANDONED: { title: "Checkout was cancelled", message: "No payment was completed. You can return and try again whenever you like." },
    PENDING: { title: "Payment is still processing", message: "We have not received final confirmation yet. Please check back shortly; your donation will only be recorded as successful after Paystack confirms it." },
    UNKNOWN: { title: "We could not confirm this payment", message: "The transaction reference is missing or could not be found. Please contact us if you believe a payment was made." },
  }[status];

  return (
    <main className="donation-result">
      <section className="donation-result-card">
        <p className="eyebrow">Donation status</p>
        <h1>{content.title}</h1>
        <p>{content.message}</p>
        {status === "PENDING" && <p className="donation-result-reference">Reference: {reference}</p>}
        <Link className="btn btn-primary" href="/">Return to portfolio</Link>
      </section>
    </main>
  );
}
