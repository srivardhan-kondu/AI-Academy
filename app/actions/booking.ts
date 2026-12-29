"use server";

import { getCurrentUser } from "@/lib/auth/session";
import { CHECKOUT_SECONDS, bookingSchema, ensureOrder, getBooking, holdSeat, reconcile, settlePayment } from "@/lib/bookings";
import { isRazorpayEnabled, validCheckoutSignature } from "@/lib/razorpay";
import { rateLimit } from "@/lib/rate-limit";

export type StartResult =
  | { step: "login" }
  | { step: "paid" }
  | { step: "error"; message: string; errors?: Record<string, string> }
  | {
      step: "checkout";
      key: string;
      orderId: string;
      amount: number;
      timeout: number;
      prefill: { name: string; email: string; contact: string };
    };

/** Validate the form, hold a seat and open a Razorpay order. The price is decided here, never by the browser. */
export async function startBooking(formData: FormData): Promise<StartResult> {
  const parsed = bookingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      step: "error",
      message: "Please check the highlighted details.",
      errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])),
    };
  }
  const user = await getCurrentUser();
  if (!user) return { step: "login" };
  if (!rateLimit(`book:${user.id}`, 10, 10 * 60_000)) return { step: "error", message: "Too many attempts. Please wait a few minutes." };
  if (!isRazorpayEnabled()) return { step: "error", message: "Online payment is not open yet. Please talk to us to book your seat." };

  try {
    const booking = await holdSeat(user.id, parsed.data);
    if (!booking) {
      return { step: "error", message: "Every seat is booked or being paid for right now. Please try again in 20 minutes, or talk to us." };
    }
    if (booking.status === "paid") return { step: "paid" };
    const order = await ensureOrder(booking);
    if (order.status === "paid") {
      const latest = await getBooking(user.id);
      if (latest) await reconcile(latest);
      return { step: "paid" };
    }
    const { fullName, email, mobile } = parsed.data;
    return {
      step: "checkout",
      key: process.env.RAZORPAY_KEY_ID!,
      orderId: order.id,
      amount: order.amount,
      timeout: CHECKOUT_SECONDS,
      prefill: { name: fullName, email, contact: `+91${mobile}` },
    };
  } catch (e) {
    console.error("[booking]", e instanceof Error ? e.message : e);
    return { step: "error", message: "We could not start the payment. You have not been charged. Please try again." };
  }
}

/** Called by the browser after Checkout succeeds. The webhook covers the case where this never arrives. */
export async function confirmPayment(orderId: string, paymentId: string, signature: string): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || [orderId, paymentId, signature].some((v) => typeof v !== "string")) return false;
  const booking = await getBooking(user.id);
  if (booking?.razorpayOrderId !== orderId || !validCheckoutSignature(orderId, paymentId, signature)) return false;
  try {
    return await settlePayment(paymentId);
  } catch (e) {
    console.error("[booking]", e instanceof Error ? e.message : e);
    return false;
  }
}
