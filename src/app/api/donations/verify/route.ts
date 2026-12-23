import { NextRequest, NextResponse } from "next/server";
import { verifyDonation } from "@/lib/paystack";

export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference")?.trim();
  if (!reference || reference.length > 100) {
    return NextResponse.json({ error: "A valid transaction reference is required." }, { status: 400 });
  }

  try {
    const result = await verifyDonation(reference);
    if (!result.found) return NextResponse.json({ error: "Donation not found." }, { status: 404 });
    return NextResponse.json({ status: result.donation.status });
  } catch (error) {
    console.error("Unable to verify donation with Paystack.", error);
    return NextResponse.json({ error: "Payment verification is temporarily unavailable." }, { status: 502 });
  }
}
