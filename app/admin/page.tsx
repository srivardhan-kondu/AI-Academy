import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { refundBooking } from "@/app/actions/admin";
import { RefundButton } from "@/components/refund-button";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { bookings } from "@/lib/db/schema";
import { batch } from "@/lib/site";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Bookings", robots: { index: false } };

const STATUS = { created: "Not paid", paid: "Paid", refunded: "Refunded" };

export default async function AdminPage() {
  await requireAdmin();
  const rows = await db.select().from(bookings).orderBy(desc(bookings.createdAt));
  const paid = rows.filter((r) => r.status === "paid").length;
  return (
    <>
      <SiteHeader book={false} />
      <main id="main" className="wrap pb-24 pt-5">
        <h1 className="display text-[4.25rem] md:text-[6rem]">Bookings</h1>
        <p className="mt-3 text-[1.25rem] font-medium">{paid} of {batch.seats} seats paid</p>
        <div className="mt-8 overflow-x-auto" tabIndex={0} role="region" aria-label="Bookings table">
          <table className="w-full min-w-[60rem] text-left text-base [&_td]:py-3 [&_td]:pr-5 [&_td]:align-top [&_th]:py-3 [&_th]:pr-5">
            <thead className="border-y-2 border-ink"><tr><th>Student</th><th>Contact</th><th>College</th><th>Status</th><th>Date</th><th>Payment ID</th></tr></thead>
            <tbody className="divide-y divide-ink/30">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="font-bold">{r.fullName}</td>
                  <td>{r.mobile}<br />{r.email}</td>
                  <td>{r.college}<br />{r.yearOfStudy}</td>
                  <td>
                    <strong>{STATUS[r.status]}</strong>
                    {r.status === "paid" && <form action={refundBooking.bind(null, r.id)}><RefundButton name={r.fullName} /></form>}
                  </td>
                  <td className="whitespace-nowrap">{formatDate(r.paidAt ?? r.createdAt)}</td>
                  <td>{r.paymentId}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={6}>No bookings yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </main>
      <SiteFooter book={false} />
    </>
  );
}
