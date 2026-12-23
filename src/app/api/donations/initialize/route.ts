import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { DonationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DONATION_MAX_KES, DONATION_MIN_KES } from "@/lib/paystack";

const donationSchema = z.object({
  amount: z.number().int().min(DONATION_MIN_KES).max(DONATION_MAX_KES),
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  message: z.string().trim().max(500).optional().default(""),
  anonymous: z.boolean(),
});

type InitializeResponse = {
  status: boolean;
  data?: { authorization_url?: string };
};

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid donation details." }, { status: 400 });
  }

  const parsed = donationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check your donation details and amount." }, { status: 400 });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json({ error: "Online donations are not configured yet." }, { status: 503 });
  }

  const reference = `don_${randomUUID()}`;
  const amountMinor = parsed.data.amount * 100;
  let donation: Awaited<ReturnType<typeof prisma.donation.create>>;
  try {
    donation = await prisma.donation.create({
      data: {
        fullName: parsed.data.fullName,
        email: parsed.data.email.toLowerCase(),
        amountMinor,
        reference,
        anonymous: parsed.data.anonymous,
        message: parsed.data.message || null,
      },
    });
  } catch {
    console.error("Unable to create pending donation record before checkout.");
    return NextResponse.json({ error: "Donations are temporarily unavailable. Please try again later." }, { status: 503 });
  }

  try {
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: donation.email,
        amount: donation.amountMinor,
        currency: donation.currency,
        reference: donation.reference,
        callback_url: new URL("/donation/verify", request.nextUrl.origin).toString(),
        metadata: { donationId: donation.id, anonymous: donation.anonymous },
      }),
      cache: "no-store",
    });
    const result = await response.json() as InitializeResponse;
    const authorizationUrl = result.data?.authorization_url;
    if (!response.ok || !result.status || !authorizationUrl) {
      await prisma.donation.update({
        where: { id: donation.id },
        data: { status: DonationStatus.FAILED, paystackStatus: "initialization_failed" },
      });
      return NextResponse.json({ error: "Unable to start Paystack checkout. Please try again." }, { status: 502 });
    }

    return NextResponse.json({ authorizationUrl });
  } catch (error) {
    await prisma.donation.update({
      where: { id: donation.id },
      data: { status: DonationStatus.FAILED, paystackStatus: "initialization_failed" },
    });
    console.error("Unable to initialize Paystack checkout.", error);
    return NextResponse.json({ error: "Unable to connect to Paystack. Please try again." }, { status: 502 });
  }
}
