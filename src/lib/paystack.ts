import { createHmac, timingSafeEqual } from "node:crypto";
import { DonationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type PaystackTransaction = {
  id: number | string;
  reference: string;
  status: string;
  amount: number;
  currency: string;
  channel?: string | null;
  paid_at?: string | null;
  created_at?: string | null;
  gateway_response?: string | null;
};

type PaystackResponse<T> = {
  status: boolean;
  message?: string;
  data?: T;
};

export const DONATION_MIN_KES = 50;
export const DONATION_MAX_KES = 1_000_000;

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  return key;
}

export function isValidPaystackSignature(body: string, signature: string | null) {
  if (!signature || !/^[a-f0-9]{128}$/i.test(signature)) return false;
  const expected = createHmac("sha512", secretKey()).update(body).digest();
  const actual = Buffer.from(signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function donationStatus(providerStatus: string): DonationStatus {
  switch (providerStatus.toLowerCase()) {
    case "success":
      return DonationStatus.SUCCESS;
    case "failed":
      return DonationStatus.FAILED;
    case "abandoned":
      return DonationStatus.ABANDONED;
    default:
      return DonationStatus.PENDING;
  }
}

function validDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function verifyDonation(reference: string) {
  const donation = await prisma.donation.findUnique({ where: { reference } });
  if (!donation) return { found: false as const };

  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secretKey()}` },
      cache: "no-store",
    },
  );
  const result = await response.json() as PaystackResponse<PaystackTransaction>;
  if (!response.ok || !result.status || !result.data) {
    throw new Error("Paystack transaction verification failed.");
  }

  const transaction = result.data;
  if (
    transaction.reference !== reference ||
    transaction.currency !== donation.currency ||
    transaction.amount !== donation.amountMinor
  ) {
    throw new Error("Paystack transaction verification did not match the donation.");
  }

  const status = donationStatus(transaction.status);
  const verifiedAt = new Date();
  await prisma.donation.updateMany({
    where: { id: donation.id, status: { not: DonationStatus.SUCCESS } },
    data: {
      status,
      paystackTransactionId: String(transaction.id),
      channel: transaction.channel ?? null,
      transactionDate: validDate(transaction.paid_at) ?? validDate(transaction.created_at),
      verifiedAt,
      paystackStatus: transaction.status,
      gatewayResponse: transaction.gateway_response ?? null,
    },
  });

  const updated = await prisma.donation.findUniqueOrThrow({ where: { id: donation.id } });
  return { found: true as const, donation: updated };
}
