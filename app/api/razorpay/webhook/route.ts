import { markRefunded, recordPayment, settlePayment } from "@/lib/bookings";
import { validWebhookSignature, type RazorpayPayment } from "@/lib/razorpay";

/** Razorpay calls this even if the student closes the browser right after paying. */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!validWebhookSignature(raw, request.headers.get("x-razorpay-signature") ?? "")) {
    return new Response("Invalid signature", { status: 400 });
  }
  const event = JSON.parse(raw) as { event: string; payload?: { payment?: { entity?: RazorpayPayment } } };
  const payment = event.payload?.payment?.entity;
  if (payment) {
    // Errors become a 500, and Razorpay then sends the event again.
    if (event.event === "payment.authorized") await settlePayment(payment.id);
    else if (event.event === "payment.captured" || event.event === "order.paid") await recordPayment(payment);
    // A payment only becomes "refunded" once the whole amount has been returned.
    else if (event.event === "refund.processed" && payment.status === "refunded") await markRefunded(payment.id);
  }
  return new Response("ok");
}
