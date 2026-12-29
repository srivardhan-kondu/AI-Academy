import "server-only";
import { and, count, eq, gt, isNull, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { bookings } from "@/lib/db/schema";
import { batch } from "@/lib/site";
import { YEARS } from "@/lib/years";
import {
  RazorpayError,
  capturePayment,
  createOrder,
  fetchOrder,
  fetchOrderPayments,
  fetchPayment,
  type RazorpayOrder,
  type RazorpayPayment,
} from "@/lib/razorpay";

/** Checkout closes after 15 minutes; the seat is held a little longer than that. */
export const CHECKOUT_SECONDS = 15 * 60;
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
    // A refunded student who books again needs a fresh order.
    const restart = mine.status === "refunded" ? { status: "created" as const, razorpayOrderId: null, razorpayPaymentId: null, paidAt: null } : {};
    return (await tx.update(bookings).set({ ...details, heldUntil, ...restart }).where(eq(bookings.id, mine.id)).returning())[0];
  });
}

/** Give the booking a Razorpay order, reusing the earlier one so nobody can pay twice. */
export async function ensureOrder(booking: Booking): Promise<RazorpayOrder> {
  const amount = batch.feeRupees * 100;
  const current = booking.razorpayOrderId;
  if (current) {
    try {
      const order = await fetchOrder(current);
      if (order.status === "paid" || order.amount === amount) return order;
    } catch (e) {
      // 400: the order is unknown to this account, e.g. after moving from test to live keys.
      if (!(e instanceof RazorpayError) || e.status !== 400) throw e;
    }
  }
  const order = await createOrder({ amount, receipt: booking.id, notes: { booking_id: booking.id } });
  const saved = await db
    .update(bookings)
    .set({ razorpayOrderId: order.id, amountPaise: amount })
    .where(and(eq(bookings.id, booking.id), current ? eq(bookings.razorpayOrderId, current) : isNull(bookings.razorpayOrderId)))
    .returning({ id: bookings.id });
  if (saved.length) return order;
  // Another tab saved an order first: use that one.
  const [row] = await db.select().from(bookings).where(eq(bookings.id, booking.id));
  if (!row?.razorpayOrderId) throw new Error("Booking changed while creating an order");
  return fetchOrder(row.razorpayOrderId);
}

/** Record a captured payment. Safe to call any number of times. Returns true if the booking is paid. */
export async function recordPayment(p: RazorpayPayment): Promise<boolean> {
  if (!p.order_id || p.status !== "captured" || p.currency !== "INR") return false;
  await db
    .update(bookings)
    .set({ status: "paid", razorpayPaymentId: p.id, paidAt: new Date() })
    .where(and(eq(bookings.razorpayOrderId, p.order_id), eq(bookings.status, "created"), eq(bookings.amountPaise, p.amount)));
  const [row] = await db.select({ status: bookings.status }).from(bookings).where(eq(bookings.razorpayOrderId, p.order_id));
  if (row?.status !== "paid") console.error("[razorpay] captured payment does not match an open booking:", p.id);
  return row?.status === "paid";
}

/** Look the payment up at Razorpay, capture it if needed, and record it. */
export async function settlePayment(paymentId: string): Promise<boolean> {
  let p = await fetchPayment(paymentId);
  if (p.status === "authorized") {
    // Never take money for an order that is not ours.
    const [ours] = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(and(eq(bookings.razorpayOrderId, p.order_id ?? ""), eq(bookings.amountPaise, p.amount)));
    if (!ours) return false;
    try {
      p = await capturePayment(p);
    } catch (e) {
      // Automatic capture may have got there first.
      if (!(e instanceof RazorpayError) || e.status !== 400) throw e;
      p = await fetchPayment(paymentId);
    }
  }
  return recordPayment(p);
}

/** Catch up with Razorpay when the browser closed before we heard about the payment. */
export async function reconcile(booking: Booking): Promise<boolean> {
  if (booking.status !== "created" || !booking.razorpayOrderId) return booking.status === "paid";
  const payments = await fetchOrderPayments(booking.razorpayOrderId);
  const done = payments.find((p) => p.status === "captured") ?? payments.find((p) => p.status === "authorized");
  return done ? settlePayment(done.id) : false;
}

export async function markRefunded(paymentId: string) {
  await db
    .update(bookings)
    .set({ status: "refunded" })
    .where(and(eq(bookings.razorpayPaymentId, paymentId), eq(bookings.status, "paid")));
}
