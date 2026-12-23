import { NextResponse } from "next/server";
import { isValidPaystackSignature, verifyDonation } from "@/lib/paystack";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  let validSignature = false;
  try {
    validSignature = isValidPaystackSignature(rawBody, signature);
  } catch (error) {
    console.error("Paystack webhook configuration is invalid.", error);
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }
  if (!validSignature) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(rawBody) as typeof event;
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  if (event.event !== "charge.success" && event.event !== "charge.failed") {
    return NextResponse.json({ received: true });
  }
  const reference = event.data?.reference;
  if (!reference || reference.length > 100) {
    return NextResponse.json({ error: "Missing transaction reference." }, { status: 400 });
  }

  try {
    const result = await verifyDonation(reference);
    if (!result.found) return NextResponse.json({ error: "Donation not found." }, { status: 404 });
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Unable to process Paystack webhook.", error);
    return NextResponse.json({ error: "Payment event could not be verified." }, { status: 503 });
  }
}
