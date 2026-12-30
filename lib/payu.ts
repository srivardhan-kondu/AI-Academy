import "server-only";
import crypto from "node:crypto";

/**
 * Minimal PayU Payment Links client: only the calls this site needs.
 * https://docs.payu.in/reference/payment-links
 */
const TEST = process.env.PAYU_ENV === "test";
const AUTH = TEST ? "https://uat-accounts.payu.in" : "https://accounts.payu.in";
const API = TEST ? "https://uatoneapi.payu.in" : "https://oneapi.payu.in";

export type PayuLink = { invoiceNumber: string; paymentLink: string; active: boolean; expiryDate: string; totalAmount: number; totalAmountCollected?: number };
/** An attempt that was only opened has the status "initiated" and no transaction ID yet. */
export type PayuTransaction = { transactionId: string | null; paymentId: string | number | null; status: string; createdOn: string };

/** PayU understood the request and said no, e.g. "Payment link not found." */
export class PayuRejected extends Error {}

export const isPayuEnabled = () => Boolean(process.env.PAYU_CLIENT_ID && process.env.PAYU_CLIENT_SECRET && process.env.PAYU_MERCHANT_ID);

let token: { value: string; expiresAt: number } | null = null;

async function accessToken(): Promise<string> {
  if (token && token.expiresAt > Date.now()) return token.value;
  const res = await fetch(`${AUTH}/oauth/token`, {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.PAYU_CLIENT_ID!,
      client_secret: process.env.PAYU_CLIENT_SECRET!,
      grant_type: "client_credentials",
      scope: "create_payment_links update_payment_links read_payment_links",
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`PayU login failed (${res.status})`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  // Renew a minute early, so a token never runs out during a call.
  token = { value: body.access_token, expiresAt: Date.now() + (body.expires_in - 60) * 1000 };
  return token.value;
}

async function call<T>(method: "GET" | "POST" | "PUT", path: string, body?: object): Promise<T> {
  const res = await fetch(`${API}/payment-links${path}`, {
    method,
    headers: { Authorization: `Bearer ${await accessToken()}`, merchantId: process.env.PAYU_MERCHANT_ID!, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (res.status === 401) token = null;
  // Rejections arrive as status -1 in the body, usually with HTTP 200.
  const reply = (await res.json().catch(() => null)) as { status?: number; message?: string; result?: T } | null;
  if (reply?.status === -1) throw new PayuRejected(`PayU: ${reply.message}`);
  if (!res.ok || reply?.status !== 0) throw new Error(`PayU ${method} failed (${res.status})`);
  return reply.result as T;
}

const IST_OFFSET = 5.5 * 60 * 60_000;
/** PayU takes times as "YYYY-MM-DD HH:mm:ss" in Indian time. */
export const toPayuTime = (d: Date) => new Date(d.getTime() + IST_OFFSET).toISOString().slice(0, 19).replace("T", " ");
/** It answers in the same format, or as "YYYY-MM-DDTHH:mm:ss.000+05:30". */
export const fromPayuTime = (s: string) => new Date(/([+-]\d\d:?\d\d|Z)$/.test(s) ? s : `${s.replace(" ", "T")}+05:30`);

export const createLink = (o: {
  invoiceNumber: string;
  bookingId: string;
  amountRupees: number;
  description: string;
  expiresAt: Date;
  returnUrl: string;
  customer: { name: string; email: string; phone: string };
}) =>
  call<PayuLink>("POST", "", {
    source: "API",
    invoiceNumber: o.invoiceNumber,
    subAmount: o.amountRupees,
    currency: "INR",
    description: o.description,
    expiryDate: toPayuTime(o.expiresAt),
    maxPaymentsAllowed: 1,
    isPartialPaymentAllowed: false,
    isAmountFilledByCustomer: false,
    viaEmail: false,
    viaSms: false,
    successURL: o.returnUrl,
    failureURL: o.returnUrl,
    customer: o.customer,
    // Sent back in the webhook, so we know which booking it is about.
    udf: { udf1: o.invoiceNumber, udf2: o.bookingId },
  });

const at = (invoiceNumber: string) => `/${encodeURIComponent(invoiceNumber)}`;
export const fetchLink = (invoiceNumber: string) => call<PayuLink>("GET", at(invoiceNumber));
/** Turn a link off for good. Returns true only if PayU confirms that it no longer takes money. */
export async function closeLink(invoiceNumber: string): Promise<boolean> {
  try {
    return (await call<PayuLink>("PUT", at(invoiceNumber), { active: false })).active === false;
  } catch (e) {
    // For example, the link has just been paid.
    if (e instanceof PayuRejected) return false;
    throw e;
  }
}
/**
 * Every attempt to pay a link since a date. PayU's reference calls this address
 * "/transactions" in places, but the live API only answers on "/txns", with a date range.
 */
export async function fetchTransactions(invoiceNumber: string, since: Date): Promise<PayuTransaction[]> {
  const DAY = 24 * 60 * 60_000;
  const query = new URLSearchParams({
    pageSize: "50",
    dateFrom: toPayuTime(new Date(since.getTime() - DAY)).slice(0, 10),
    dateTo: toPayuTime(new Date(Date.now() + DAY)).slice(0, 10),
  });
  const result = await call<{ data?: PayuTransaction[] | null } | null>("GET", `${at(invoiceNumber)}/txns?${query}`);
  const list = result?.data ?? [];
  // Fail loudly: a payment must never be missed in silence.
  if (!Array.isArray(list) || list.some((t) => typeof t.status !== "string")) throw new Error("PayU sent transactions in an unknown format");
  return list;
}

/** Check the hash on a webhook. Payment Links sign with the client secret, not the merchant salt. */
export function validWebhookHash(f: URLSearchParams): boolean {
  const secret = process.env.PAYU_CLIENT_SECRET;
  if (!secret) return false;
  const v = (name: string) => f.get(name) ?? "";
  const message = [
    secret, v("status"), "", "", "", "", "",
    v("udf5"), v("udf4"), v("udf3"), v("udf2"), v("udf1"),
    v("email"), v("firstname"), v("productinfo"), v("amount"), v("txnid"), v("key"),
  ].join("|");
  const expected = Buffer.from(crypto.createHash("sha512").update(message).digest("hex"));
  const given = Buffer.from(v("hash").toLowerCase());
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}
