import "server-only";
import crypto from "node:crypto";

/** Minimal Razorpay client: only the calls this site needs. */

const API = "https://api.razorpay.com/v1";

export type RazorpayOrder = { id: string; amount: number; currency: string; status: "created" | "attempted" | "paid" };
export type RazorpayPayment = {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
};

export class RazorpayError extends Error {
  constructor(
    readonly status: number,
    description: string,
  ) {
    super(`Razorpay ${status}: ${description}`);
  }
}

export const isRazorpayEnabled = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

async function call<T>(path: string, body?: object): Promise<T> {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: { description?: string } } | null;
    throw new RazorpayError(res.status, err?.error?.description ?? "request failed");
  }
  return res.json() as Promise<T>;
}

export const createOrder = (o: { amount: number; receipt: string; notes: Record<string, string> }) =>
  call<RazorpayOrder>("/orders", { ...o, currency: "INR" });
export const fetchOrder = (id: string) => call<RazorpayOrder>(`/orders/${encodeURIComponent(id)}`);
export const fetchOrderPayments = async (id: string) =>
  (await call<{ items: RazorpayPayment[] }>(`/orders/${encodeURIComponent(id)}/payments`)).items;
export const fetchPayment = (id: string) => call<RazorpayPayment>(`/payments/${encodeURIComponent(id)}`);
export const capturePayment = (p: RazorpayPayment) =>
  call<RazorpayPayment>(`/payments/${encodeURIComponent(p.id)}/capture`, { amount: p.amount, currency: p.currency });

function validHmac(message: string, signature: string, secret: string | undefined) {
  if (!secret) return false;
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(message).digest("hex"));
  const given = Buffer.from(signature);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

/** Signature that Checkout hands to the browser after a payment. */
export const validCheckoutSignature = (orderId: string, paymentId: string, signature: string) =>
  validHmac(`${orderId}|${paymentId}`, signature, process.env.RAZORPAY_KEY_SECRET);

/** Signature on webhook calls. `rawBody` must be the body exactly as received. */
export const validWebhookSignature = (rawBody: string, signature: string) =>
  validHmac(rawBody, signature, process.env.RAZORPAY_WEBHOOK_SECRET);
