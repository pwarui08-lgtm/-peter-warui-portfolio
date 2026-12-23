import { NextRequest, NextResponse } from "next/server";
import { DonationStatus, Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function csvCell(value: string | number | boolean | Date | null) {
  const text = value instanceof Date ? value.toISOString() : value == null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const query = params.get("q")?.trim().slice(0, 100) ?? "";
  const statusValue = params.get("status");
  const status = Object.values(DonationStatus).includes(statusValue as DonationStatus)
    ? statusValue as DonationStatus
    : undefined;
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const fromDate = /^\d{4}-\d{2}-\d{2}$/.test(from) ? new Date(`${from}T00:00:00.000Z`) : null;
  const toDate = /^\d{4}-\d{2}-\d{2}$/.test(to) ? new Date(`${to}T00:00:00.000Z`) : null;
  const where: Prisma.DonationWhereInput = {
    ...(status ? { status } : {}),
    ...(fromDate && !Number.isNaN(fromDate.getTime()) ? { createdAt: { gte: fromDate } } : {}),
    ...(toDate && !Number.isNaN(toDate.getTime())
      ? { createdAt: { ...(fromDate ? { gte: fromDate } : {}), lt: new Date(toDate.getTime() + 24 * 60 * 60 * 1000) } }
      : {}),
    ...(query
      ? { OR: [
          { fullName: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
          { reference: { contains: query, mode: "insensitive" } },
        ] }
      : {}),
  };
  const donations = await prisma.donation.findMany({ where, orderBy: { createdAt: "desc" } });
  const headers = [
    "Donor name", "Donor email", "Amount KES", "Currency", "Payment method", "Reference",
    "Paystack transaction ID", "Status", "Anonymous", "Message", "Donation date", "Verified at",
  ];
  const rows = donations.map((donation) => [
    donation.fullName,
    donation.email,
    (donation.amountMinor / 100).toFixed(2),
    donation.currency,
    donation.channel,
    donation.reference,
    donation.paystackTransactionId,
    donation.status,
    donation.anonymous,
    donation.message,
    donation.transactionDate ?? donation.createdAt,
    donation.verifiedAt,
  ].map(csvCell).join(","));
  const csv = [headers.map(csvCell).join(","), ...rows].join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="donations.csv"',
      "Cache-Control": "no-store",
    },
  });
}
