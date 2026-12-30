import { settle } from "@/lib/bookings";
import { validWebhookHash } from "@/lib/payu";

/**
 * PayU calls this even if the student closes the browser right after paying. The call only
 * tells us where to look: settle() asks PayU itself before it books the seat.
 * Refund callbacks carry no hash, so they are refused here. Refunds are marked on /admin.
 */
export async function POST(request: Request) {
  const form = new URLSearchParams(await request.text());
  if (!validWebhookHash(form)) return new Response("Invalid hash", { status: 400 });
  const invoiceNumber = form.get("udf1");
  const bookingId = form.get("udf2");
  // Payments made some other way on the same PayU account are not ours to handle.
  if (form.get("status") === "success" && invoiceNumber && bookingId) await settle(bookingId, invoiceNumber);
  return new Response("ok");
}
