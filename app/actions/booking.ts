"use server";

import { getCurrentUser } from "@/lib/auth/session";
import { bookingSchema, ensureLink, holdSeat } from "@/lib/bookings";
import { isPayuEnabled } from "@/lib/payu";
import { rateLimit } from "@/lib/rate-limit";

export type StartResult =
  | { step: "login" }
  | { step: "paid" }
  | { step: "error"; message: string; errors?: Record<string, string> }
  | { step: "pay"; url: string };

/** Validate the form, hold a seat and get a PayU payment link. The price is decided here, never by the browser. */
export async function startBooking(formData: FormData): Promise<StartResult> {
  const parsed = bookingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      step: "error",
      message: "Please check the highlighted details.",
      errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])),
    };
  }
  try {
    const user = await getCurrentUser();
    if (!user) return { step: "login" };
    if (!rateLimit(`book:${user.id}`, 10, 10 * 60_000)) return { step: "error", message: "Too many attempts. Please wait a few minutes." };
    if (!isPayuEnabled()) return { step: "error", message: "Online payment is not open yet. Please talk to us to book your seat." };

    const booking = await holdSeat(user.id, parsed.data);
    if (!booking) {
      return { step: "error", message: "Every seat is booked or being paid for right now. Please try again in 20 minutes, or talk to us." };
    }
    if (booking.status === "paid") return { step: "paid" };
    const link = await ensureLink(booking);
    if (link.step === "pending") {
      return { step: "error", message: "Your bank is still confirming your last payment. Please do not pay again. Check My seat in a few minutes, or talk to us." };
    }
    return link;
  } catch (e) {
    console.error("[booking]", e instanceof Error ? e.message : e);
    return { step: "error", message: "We could not start the payment. You have not been charged. Please try again." };
  }
}
