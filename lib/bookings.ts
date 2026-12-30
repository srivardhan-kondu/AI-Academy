import "server-only";
import { and, count, eq, gt, isNull, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { bookings } from "@/lib/db/schema";
import { batch, site } from "@/lib/site";
import { YEARS } from "@/lib/years";
import { PayuRejected, closeLink, createLink, fetchLink, fetchTransactions, fromPayuTime, type PayuTransaction } from "@/lib/payu";
import { siteUrl } from "@/lib/utils";

/** A payment link stops working when the hold on the seat ends. */
const HOLD_MS = 20 * 60_000;
const SEAT_LOCK = 730_015;

export type Booking = typeof bookings.$inferSelect;

export const bookingSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  mobile: z
    .string()
    .transform((s) => s.replace(/[\s()-]/g, "").replace(/^(\+91|91(?=\d{10}$)|0)/, ""))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number")),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  college: z.string().trim().min(2, "Enter your college").max(150),
  yearOfStudy: z.enum(YEARS, "Choose your year of study"),
});
export type BookingDetails = z.infer<typeof bookingSchema>;

export async function getBooking(userId: string): Promise<Booking | null> {
  return (await db.select().from(bookings).where(eq(bookings.userId, userId)))[0] ?? null;
}

/**
 * Save the student's details and hold a seat while they pay.
 * Returns null when every seat is paid for or being paid for right now.
 */
export async function holdSeat(userId: string, details: BookingDetails): Promise<Booking | null> {
  return db.transaction(async (tx) => {
    // One at a time, so two students cannot both take the last seat.
    await tx.execute(sql`select pg_advisory_xact_lock(${SEAT_LOCK})`);
    const [mine] = await tx.select().from(bookings).where(eq(bookings.userId, userId));
    if (mine?.status === "paid") return mine;

    const [{ taken }] = await tx
      .select({ taken: count() })
      .from(bookings)
      .where(
        and(
          or(isNull(bookings.userId), ne(bookings.userId, userId)),
          or(eq(bookings.status, "paid"), and(eq(bookings.status, "created"), gt(bookings.heldUntil, new Date()))),
        ),
      );
    if (taken >= batch.seats) return null;

    const heldUntil = new Date(Date.now() + HOLD_MS);
    if (!mine) {
      return (await tx.insert(bookings).values({ ...details, userId, heldUntil, amountPaise: batch.feeRupees * 100 }).returning())[0];
    }
    // A refunded student who books again needs a fresh payment link.
    const restart = mine.status === "refunded" ? { status: "created" as const, paymentLinkId: null, paymentId: null, paidAt: null } : {};
    return (await tx.update(bookings).set({ ...details, heldUntil, ...restart }).where(eq(bookings.id, mine.id)).returning())[0];
  });
}

/** A link with less time left than this is replaced, so nobody runs out of time while paying. */
const MIN_LINK_MS = 5 * 60_000;
/** A bank can take a while to confirm. After a day we stop waiting for an answer. */
const PENDING_MS = 24 * 60 * 60_000;

const isSuccess = (t: PayuTransaction) => t.status.toLowerCase() === "success";
const isPending = (t: PayuTransaction) => t.status.toLowerCase() === "pending" && !(Date.now() - fromPayuTime(t.createdOn).getTime() > PENDING_MS);

export type LinkResult = { step: "pay"; url: string } | { step: "paid" } | { step: "pending" };

/** Find or make the one payment link of a booking. At most one link works at a time, and it takes one payment. */
export async function ensureLink(booking: Booking): Promise<LinkResult> {
  const current = booking.paymentLinkId;
  if (current) {
    const unknown = (e: unknown) => {
      if (e instanceof PayuRejected) return null;
      throw e;
    };
    const link = await fetchLink(current).catch(unknown);
    // PayU does not know the link, e.g. after moving from test to live credentials: make a new one.
    if (link) {
      const transactions = (await fetchTransactions(current, booking.createdAt).catch(unknown)) ?? [];
      if (transactions.some(isSuccess)) {
        if (!(await settle(booking.id, current))) throw new Error(`PayU shows a payment for ${current} that does not match the booking`);
        return { step: "paid" };
      }
      // PayU marks a link as expired the moment it is paid, so expired alone does not mean unpaid.
      if (Number(link.totalAmountCollected) > 0) return { step: "pending" };
      const left = fromPayuTime(link.expiryDate).getTime() - Date.now();
      if (link.active && !(left <= MIN_LINK_MS)) return { step: "pay", url: link.paymentLink };
      // Money may still arrive through the old link, so do not offer a second one yet.
      if (transactions.some(isPending)) return { step: "pending" };
      // A link that went off early has probably just been paid. One that is still on must be closed first.
      const expired = left <= 0;
      if (!expired && !(link.active && (await closeLink(current)))) return { step: "pending" };
    }
  }

  const invoiceNumber = `PA${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
  const link = await createLink({
    invoiceNumber,
    bookingId: booking.id,
    amountRupees: batch.feeRupees,
    description: site.name,
    expiresAt: booking.heldUntil,
    returnUrl: `${siteUrl()}/api/payu/return`,
    customer: { name: booking.fullName, email: booking.email, phone: booking.mobile },
  });
  const saved = await db
    .update(bookings)
    .set({ paymentLinkId: invoiceNumber, amountPaise: batch.feeRupees * 100 })
    .where(and(eq(bookings.id, booking.id), eq(bookings.status, "created"), current ? eq(bookings.paymentLinkId, current) : isNull(bookings.paymentLinkId)))
    .returning({ id: bookings.id });
  if (saved.length) return { step: "pay", url: link.paymentLink };

  // Another tab got there first: use that link. Nobody has seen this one, so it is fine if closing it fails.
  await closeLink(invoiceNumber).catch(() => false);
  const [row] = await db.select().from(bookings).where(eq(bookings.id, booking.id));
  if (row?.status === "paid") return { step: "paid" };
  if (!row?.paymentLinkId) throw new Error("Booking changed while creating a payment link");
  return { step: "pay", url: (await fetchLink(row.paymentLinkId)).paymentLink };
}

/**
 * Ask PayU whether a link was paid, and book the seat if it was. Safe to call any number of
 * times. This is the only way a booking becomes paid. Returns true if the booking is paid.
 */
export async function settle(bookingId: string, invoiceNumber: string): Promise<boolean> {
  const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId));
  if (!booking) return false;
  const payment = (await fetchTransactions(invoiceNumber, booking.createdAt)).find(isSuccess);
  if (!payment) return false;
  const paymentId = String(payment.transactionId ?? payment.paymentId ?? invoiceNumber);
  // PayU lists the settled amount, which can be lower than what the student paid. The link has
  // one fixed price that only our server sets, so check that instead.
  const link = await fetchLink(invoiceNumber);
  if (Math.round(Number(link.totalAmount) * 100) !== booking.amountPaise) {
    console.error("[payu] a payment does not match the price of the booking:", paymentId);
    return false;
  }
  const saved = await db
    .update(bookings)
    .set({ status: "paid", paymentLinkId: invoiceNumber, paymentId, paidAt: new Date() })
    .where(and(eq(bookings.id, booking.id), eq(bookings.status, "created")))
    .returning({ id: bookings.id });
  if (saved.length) return true;
  const [now] = await db.select().from(bookings).where(eq(bookings.id, booking.id));
  if (now?.paymentId !== paymentId) console.error("[payu] a second payment arrived for a booking, check if it needs a refund:", paymentId);
  return now?.status === "paid";
}

/** Catch up with PayU when the browser closed before we heard about the payment. */
export async function reconcile(booking: Booking): Promise<boolean> {
  if (booking.status !== "created" || !booking.paymentLinkId) return booking.status === "paid";
  return settle(booking.id, booking.paymentLinkId);
}

/** Free the seat of a student whose money was returned from the PayU Dashboard. */
export async function markRefunded(bookingId: string) {
  await db
    .update(bookings)
    .set({ status: "refunded" })
    .where(and(eq(bookings.id, bookingId), eq(bookings.status, "paid")));
}
