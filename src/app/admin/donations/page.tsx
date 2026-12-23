import { redirect } from "next/navigation";
import Link from "next/link";
import { DonationStatus, Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type SearchParams = Record<string, string | string[] | undefined>;

const pageSize = 20;
const statusNames: Record<DonationStatus, string> = {
  PENDING: "Pending",
  SUCCESS: "Successful",
  FAILED: "Failed",
  ABANDONED: "Abandoned",
};

function firstParam(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

function formatKES(amountMinor: number) {
  return new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES" }).format(amountMinor / 100);
}

function formatDate(date: Date | null) {
  return date ? new Intl.DateTimeFormat("en-KE", { dateStyle: "medium", timeStyle: "short" }).format(date) : "—";
}

export default async function AdminDonationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await requireAdmin();
  if (!user) redirect("/admin/login");

  const params = await searchParams;
  const query = firstParam(params.q).trim().slice(0, 100);
  const statusValue = firstParam(params.status);
  const status = Object.values(DonationStatus).includes(statusValue as DonationStatus)
    ? statusValue as DonationStatus
    : undefined;
  const from = firstParam(params.from);
  const to = firstParam(params.to);
  const sortValue = firstParam(params.sort);
  const sort = ["oldest", "amount_desc", "amount_asc"].includes(sortValue) ? sortValue : "newest";
  const requestedPage = Number.parseInt(firstParam(params.page), 10);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const fromDate = /^\d{4}-\d{2}-\d{2}$/.test(from) ? new Date(`${from}T00:00:00.000Z`) : null;
  const toDate = /^\d{4}-\d{2}-\d{2}$/.test(to) ? new Date(`${to}T00:00:00.000Z`) : null;

  const where: Prisma.DonationWhereInput = {
    ...(status ? { status } : {}),
    ...(fromDate && !Number.isNaN(fromDate.getTime()) ? { createdAt: { gte: fromDate } } : {}),
    ...(toDate && !Number.isNaN(toDate.getTime())
      ? { createdAt: { ...(fromDate ? { gte: fromDate } : {}), lt: new Date(toDate.getTime() + 24 * 60 * 60 * 1000) } }
      : {}),
    ...(query
      ? {
          OR: [
            { fullName: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { reference: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const orderBy: Prisma.DonationOrderByWithRelationInput = sort === "oldest"
    ? { createdAt: "asc" }
    : sort === "amount_desc"
      ? { amountMinor: "desc" }
      : sort === "amount_asc"
        ? { amountMinor: "asc" }
        : { createdAt: "desc" };

  const chartStart = new Date();
  chartStart.setDate(1);
  chartStart.setHours(0, 0, 0, 0);
  chartStart.setMonth(chartStart.getMonth() - 11);
  const monthBuckets = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(chartStart);
    date.setMonth(chartStart.getMonth() + index);
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: date.toLocaleDateString("en-KE", { month: "short" }),
      count: 0,
      amountMinor: 0,
    };
  });

  const [
    donations,
    totalFiltered,
    totalSuccessful,
    successfulAmount,
    pendingCount,
    failedCount,
    uniqueDonors,
    recentDonations,
    popularAmounts,
  ] = await Promise.all([
    prisma.donation.findMany({ where, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.donation.count({ where }),
    prisma.donation.count({ where: { status: DonationStatus.SUCCESS } }),
    prisma.donation.aggregate({ where: { status: DonationStatus.SUCCESS }, _sum: { amountMinor: true } }),
    prisma.donation.count({ where: { status: DonationStatus.PENDING } }),
    prisma.donation.count({ where: { status: DonationStatus.FAILED } }),
    prisma.donation.findMany({ where: { status: DonationStatus.SUCCESS }, distinct: ["email"], select: { email: true } }),
    prisma.donation.findMany({
      where: { createdAt: { gte: chartStart } },
      select: { createdAt: true, amountMinor: true, status: true },
    }),
    prisma.donation.groupBy({
      by: ["amountMinor"],
      _count: { _all: true },
      orderBy: { _count: { amountMinor: "desc" } },
      take: 5,
    }),
  ]);

  for (const donation of recentDonations) {
    const bucket = monthBuckets.find((item) => item.key === `${donation.createdAt.getFullYear()}-${donation.createdAt.getMonth()}`);
    if (!bucket) continue;
    bucket.count += 1;
    if (donation.status === DonationStatus.SUCCESS) bucket.amountMinor += donation.amountMinor;
  }
  const maxMonthlyAmount = Math.max(1, ...monthBuckets.map((item) => item.amountMinor));
  const maxMonthlyCount = Math.max(1, ...monthBuckets.map((item) => item.count));
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));

  function queryHref(nextPage: number) {
    const search = new URLSearchParams();
    if (query) search.set("q", query);
    if (status) search.set("status", status);
    if (from) search.set("from", from);
    if (to) search.set("to", to);
    if (sort !== "newest") search.set("sort", sort);
    search.set("page", String(nextPage));
    return `/admin/donations?${search.toString()}`;
  }

  const exportParams = new URLSearchParams();
  if (query) exportParams.set("q", query);
  if (status) exportParams.set("status", status);
  if (from) exportParams.set("from", from);
  if (to) exportParams.set("to", to);

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-logo">PW</div><strong>Portfolio Admin</strong>
        <nav><a href="/admin">Overview</a><a href="/admin">Projects</a><a href="/admin/donations" aria-current="page">Donations</a><a href="/admin">Profile</a><a href="/admin">Media</a><a href="/admin">Settings</a></nav>
        <form action="/auth/logout"><button className="admin-logout" type="submit">Logout</button></form>
      </aside>
      <section className="admin-content">
        <header className="admin-header"><div><p>ADMIN // DONATIONS</p><h1>Donation management</h1></div><span>{user.email}</span></header>
        <div className="stats-grid donation-admin-stats">
          <article><span>Total donations received</span><strong>{totalSuccessful}</strong></article>
          <article><span>Total amount collected</span><strong>{formatKES(successfulAmount._sum.amountMinor ?? 0)}</strong></article>
          <article><span>Successful donations</span><strong>{totalSuccessful}</strong></article>
          <article><span>Pending donations</span><strong>{pendingCount}</strong></article>
          <article><span>Failed donations</span><strong>{failedCount}</strong></article>
          <article><span>Unique supporters</span><strong>{uniqueDonors.length}</strong></article>
        </div>

        <section className="admin-panel donation-analytics">
          <h2>Donation analytics · last 12 months</h2>
          <div className="donation-chart-grid">
            <div className="donation-chart">
              <h3>Verified collection (KES)</h3>
              <div className="donation-bars" role="img" aria-label="Monthly verified donation collection">
                {monthBuckets.map((month) => (
                  <div className="donation-bar-item" key={month.key} title={`${month.label}: ${formatKES(month.amountMinor)}`}>
                    <span className="donation-bar-value">{month.amountMinor ? formatKES(month.amountMinor) : ""}</span>
                    <div className="donation-bar-track"><i style={{ height: `${Math.max(3, month.amountMinor / maxMonthlyAmount * 100)}%` }} /></div>
                    <small>{month.label}</small>
                  </div>
                ))}
              </div>
            </div>
            <div className="donation-chart">
              <h3>Transaction trends</h3>
              <div className="donation-bars" role="img" aria-label="Monthly donation transaction counts">
                {monthBuckets.map((month) => (
                  <div className="donation-bar-item" key={month.key} title={`${month.label}: ${month.count} transactions`}>
                    <span className="donation-bar-value">{month.count || ""}</span>
                    <div className="donation-bar-track"><i className="cyan" style={{ height: `${Math.max(3, month.count / maxMonthlyCount * 100)}%` }} /></div>
                    <small>{month.label}</small>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="donation-popular">
            <h3>Most frequently selected amounts</h3>
            {popularAmounts.length ? popularAmounts.map((item) => (
              <span key={item.amountMinor}>{formatKES(item.amountMinor)} <small>({item._count._all})</small></span>
            )) : <p className="muted">No donation amounts recorded yet.</p>}
          </div>
        </section>

        <section className="admin-panel donation-transactions">
          <div className="donation-table-header">
            <div><h2>Donation transactions</h2><p className="muted">{totalFiltered} transaction{totalFiltered === 1 ? "" : "s"} matching your filters</p></div>
            <a className="donation-export" href={`/api/admin/donations/export${exportParams.size ? `?${exportParams.toString()}` : ""}`}>Export CSV</a>
          </div>
          <form className="donation-filters" method="get">
            <label>Search<input name="q" defaultValue={query} placeholder="Name, email or reference" /></label>
            <label>Status<select name="status" defaultValue={status ?? ""}><option value="">All statuses</option>{Object.values(DonationStatus).map((value) => <option value={value} key={value}>{statusNames[value]}</option>)}</select></label>
            <label>From<input type="date" name="from" defaultValue={from} /></label>
            <label>To<input type="date" name="to" defaultValue={to} /></label>
            <label>Sort<select name="sort" defaultValue={sort}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="amount_desc">Amount: high to low</option><option value="amount_asc">Amount: low to high</option></select></label>
            <button type="submit">Apply filters</button>
          </form>
          <div className="donation-table-wrap">
            <table className="donation-table">
              <thead><tr><th>Donor</th><th>Amount</th><th>Payment method</th><th>Reference</th><th>Status</th><th>Donation date</th><th>Details</th></tr></thead>
              <tbody>
                {donations.map((donation) => (
                  <tr key={donation.id}>
                    <td>{donation.fullName}<small>{donation.email}</small></td>
                    <td>{formatKES(donation.amountMinor)}</td>
                    <td>{donation.channel ?? "—"}</td>
                    <td className="donation-reference">{donation.reference}</td>
                    <td><span className={`donation-status ${donation.status.toLowerCase()}`}>{statusNames[donation.status]}</span></td>
                    <td>{formatDate(donation.transactionDate ?? donation.createdAt)}</td>
                    <td><details><summary>View</summary><div className="donation-detail"><p><b>Public acknowledgement:</b> {donation.anonymous ? "Anonymous" : "Name may be acknowledged"}</p><p><b>Message:</b> {donation.message || "—"}</p><p><b>Paystack transaction:</b> {donation.paystackTransactionId ?? "—"}</p><p><b>Provider status:</b> {donation.paystackStatus ?? "—"}</p><p><b>Verified at:</b> {formatDate(donation.verifiedAt)}</p><p><b>Gateway response:</b> {donation.gatewayResponse ?? "—"}</p></div></details></td>
                  </tr>
                ))}
                {!donations.length && <tr><td className="donation-empty" colSpan={7}>No donations match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="donation-pagination">
            <span>Page {Math.min(page, totalPages)} of {totalPages}</span>
            <div>{page > 1 && <Link href={queryHref(page - 1)}>Previous</Link>}{page < totalPages && <Link href={queryHref(page + 1)}>Next</Link>}</div>
          </div>
        </section>
      </section>
    </main>
  );
}
