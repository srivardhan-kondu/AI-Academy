/**
 * Booking, payment and login rules. Run with `npm test`. PayU is faked: no real calls.
 * Each run uses a throwaway Postgres schema in the Neon database (dropped afterwards),
 * so real data is never touched.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { batch } from "../lib/site";
import { createHash } from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { Client } from "pg";

const TEST_SCHEMA = `test_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
// A session-level search_path needs a direct (non-pooled) Neon connection.
process.env.DATABASE_URL = (process.env.DATABASE_URL ?? "").replace("-pooler.", ".");
process.env.DATABASE_SCHEMA = TEST_SCHEMA;

async function adminSql(sqlText: string) {
  const c = new Client({ connectionString: process.env.DATABASE_URL!.replace("sslmode=require", "sslmode=verify-full") });
  await c.connect();
  await c.query(sqlText);
  await c.end();
}

type Mods = {
  db: typeof import("../lib/db");
  schema: typeof import("../lib/db/schema");
  bookings: typeof import("../lib/bookings");
  payu: typeof import("../lib/payu");
  orm: typeof import("drizzle-orm");
  google: typeof import("../lib/auth/google");
};
let m: Mods;

/* A tiny in-memory PayU. */
type Txn = import("../lib/payu").PayuTransaction;
type FakeLink = { invoiceNumber: string; paymentLink: string; active: boolean; expiryDate: string; totalAmount: number; totalAmountCollected: number; subAmount: number; maxPaymentsAllowed: number; udf: Record<string, string>; txns: Txn[] };
const links = new Map<string, FakeLink>();
/** What PayU does when the site tries to turn a link off. */
let closing: "works" | "ignored" | "refused" = "works";
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = new URL(String(input));
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  if (url.origin === "https://uat-accounts.payu.in") return json({ access_token: "token-1", expires_in: 7200 });
  assert.equal(url.origin, "https://uatoneapi.payu.in", `unexpected request to ${url}`);
  const headers = new Headers(init?.headers);
  assert.equal(headers.get("authorization"), "Bearer token-1");
  assert.equal(headers.get("merchantid"), "merchant-1");
  const [, id, sub] = url.pathname.split("/").slice(1);
  const ok = (result: unknown) => json({ status: 0, message: "success", result });
  const no = (message: string) => json({ status: -1, message, result: null }, 400);
  if (init?.method === "POST") {
    const body = JSON.parse(String(init.body));
    assert.ok(body.invoiceNumber.length <= 25, "PayU allows 25 characters");
    links.set(body.invoiceNumber, { ...body, totalAmount: body.subAmount, totalAmountCollected: 0, paymentLink: `https://pay.test/${body.invoiceNumber}`, active: true, txns: [] });
    return ok(links.get(body.invoiceNumber));
  }
  const link = links.get(id);
  if (!link) return no("PaymentLink not found");
  if (init?.method === "DELETE") return json({ status: 405, message: "Request method 'DELETE' is not supported" }, 405);
  if (init?.method === "PUT") {
    if (closing === "refused") return no("Link cannot be updated");
    if (closing === "works") link.active = JSON.parse(String(init.body)).active;
    return ok(link);
  }
  // Reading a link gives the expiry in another format than creating one.
  if (!sub) return ok({ ...link, expiryDate: `${link.expiryDate.replace(" ", "T")}.000+05:30` });
  // The live API has no "/transactions" address, and "/txns" needs a date range.
  if (sub !== "txns") return json({ status: 404, message: "No static resource", result: null }, 404);
  const [from, to] = [url.searchParams.get("dateFrom"), url.searchParams.get("dateTo")];
  if (!from || !to) return no("Required request parameter 'dateFrom' is not present");
  return ok({ pageSize: 50, pages: 1, rows: link.txns.length, pageOffset: 0, data: link.txns.filter((t) => t.createdOn >= from && t.createdOn.slice(0, 10) <= to) });
}) as typeof fetch;

before(async () => {
  process.env.PAYU_ENV = "test";
  process.env.PAYU_CLIENT_ID = "client-1";
  process.env.PAYU_CLIENT_SECRET = "client-secret";
  process.env.PAYU_MERCHANT_ID = "merchant-1";
  // drizzle-kit qualifies foreign keys with "public": point them at the test schema instead.
  const dir = path.resolve("drizzle");
  const ddl = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => fs.readFileSync(path.join(dir, f), "utf8"))
    .join("\n--> statement-breakpoint\n")
    .replaceAll('"public".', `"${TEST_SCHEMA}".`)
    .replaceAll("--> statement-breakpoint", "");
  await adminSql(`CREATE SCHEMA ${TEST_SCHEMA}; SET search_path TO ${TEST_SCHEMA}; ${ddl}`);
  m = {
    db: await import("../lib/db"),
    schema: await import("../lib/db/schema"),
    bookings: await import("../lib/bookings"),
    payu: await import("../lib/payu"),
    orm: await import("drizzle-orm"),
    google: await import("../lib/auth/google"),
  };
});

after(async () => {
  await m?.db.pool.end();
  await adminSql(`DROP SCHEMA IF EXISTS ${TEST_SCHEMA} CASCADE`);
});

const details = { fullName: "Asha Rao", mobile: "9876543210", email: "asha@test.local", college: "MCC", yearOfStudy: "Final year" as const };

async function makeStudents(n: number) {
  const rows = Array.from({ length: n }, () => crypto.randomUUID()).map((id) => ({ id, email: `${id}@test.local`, passwordHash: "x" }));
  await m.db.db.insert(m.schema.users).values(rows);
  return rows.map((r) => r.id);
}
const reset = () => m.db.db.delete(m.schema.bookings);
/** Add a transaction to the link of a booking, as PayU does when a student pays. */
function pay(invoice: string, extra: Partial<Txn> = {}): Txn {
  const t: Txn = { transactionId: `txn_${crypto.randomUUID()}`, paymentId: 1, status: "success", createdOn: `${m.payu.toPayuTime(new Date())}.0`, ...extra };
  const link = links.get(invoice)!;
  link.txns.push(t);
  // PayU ends a link the moment it is paid.
  if (t.status === "success") Object.assign(link, { active: false, totalAmountCollected: link.totalAmount, expiryDate: m.payu.toPayuTime(new Date()) });
  return t;
}
/** Hold a seat and open the payment page. */
async function start(userId: string) {
  const result = await m.bookings.ensureLink((await m.bookings.holdSeat(userId, details))!);
  return { result, booking: (await m.bookings.getBooking(userId))! };
}
async function quietly<T>(fn: () => Promise<T>) {
  const log = console.error;
  console.error = () => {};
  try {
    return await fn();
  } finally {
    console.error = log;
  }
}

test("tests run in an isolated schema", async () => {
  const r = await m.db.db.execute(m.orm.sql`select current_schema() as s`);
  assert.equal(r.rows[0].s, TEST_SCHEMA);
});

test("only same-site paths are allowed after login", async () => {
  const { safeNext } = await import("../lib/utils");
  assert.equal(safeNext("/book"), "/book");
  for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "/\t/evil.com", "", null, ["/a"]]) assert.equal(safeNext(bad), null);
});

test("booking details are checked and mobile numbers normalised", () => {
  const { bookingSchema } = m.bookings;
  for (const mobile of ["9876543210", "+91 98765 43210", "919876543210", "09876543210"]) {
    assert.equal(bookingSchema.parse({ ...details, mobile }).mobile, "9876543210");
  }
  assert.equal(bookingSchema.parse({ ...details, mobile: "9198765432" }).mobile, "9198765432", "a number that starts with 91 is left alone");
  assert.equal(bookingSchema.safeParse({ ...details, mobile: "12345" }).success, false);
  assert.equal(bookingSchema.safeParse({ ...details, yearOfStudy: "x" }).success, false);
});

test("the batch never holds more than 30 seats, even when students book at once", async () => {
  await reset();
  const ids = await makeStudents(33);
  const results = await Promise.all(ids.map((id) => m.bookings.holdSeat(id, details)));
  assert.equal(results.filter(Boolean).length, 30);
  const holder = results.find(Boolean)!;
  assert.ok(await m.bookings.holdSeat(holder.userId!, details), "a student who holds a seat can retry");
  // An unpaid hold that runs out frees the seat.
  const late = ids[results.findIndex((r) => !r)];
  await m.db.db.update(m.schema.bookings).set({ heldUntil: new Date(0) }).where(m.orm.eq(m.schema.bookings.id, holder.id));
  assert.ok(await m.bookings.holdSeat(late, details));
});

test("a retry reuses the same link, so a student cannot pay twice", async () => {
  await reset();
  const [id] = await makeStudents(1);
  const first = await start(id);
  const link = links.get(first.booking.paymentLinkId!)!;
  assert.equal(link.subAmount, batch.feeRupees, "charged in rupees");
  assert.equal(link.maxPaymentsAllowed, 1);
  assert.equal(link.expiryDate, m.payu.toPayuTime(first.booking.heldUntil), "the link ends with the hold");
  assert.deepEqual((await start(id)).result, first.result);
  // Two tabs at the same moment also end up with one working link.
  const [other] = await makeStudents(1);
  const b = (await m.bookings.holdSeat(other, details))!;
  const [x, y] = await Promise.all([m.bookings.ensureLink(b), m.bookings.ensureLink(b)]);
  assert.deepEqual(x, y);
  assert.equal([...links.values()].filter((l) => l.udf.udf2 === b.id && l.active).length, 1);
});

test("an expired link is replaced, unless a bank is still confirming it", async () => {
  await reset();
  const [id] = await makeStudents(1);
  const first = (await start(id)).booking.paymentLinkId!;
  const old = links.get(first)!;
  old.expiryDate = m.payu.toPayuTime(new Date(Date.now() + 60_000));
  const pending = pay(first, { status: "pending" });
  assert.equal((await start(id)).result.step, "pending");
  assert.equal((await m.bookings.getBooking(id))?.paymentLinkId, first);
  pending.status = "failure";
  const next = await start(id);
  assert.equal(next.result.step, "pay");
  assert.notEqual(next.booking.paymentLinkId, first);
  assert.equal(old.active, false, "the old link no longer works");
  // Money that still arrives through the old link books the seat.
  pay(first);
  assert.equal(await m.bookings.settle(next.booking.id, first), true);
  assert.equal((await m.bookings.getBooking(id))?.status, "paid");
});

test("no second link while the first one might still take money", async () => {
  await reset();
  const [id] = await makeStudents(1);
  const { booking } = await start(id);
  const link = links.get(booking.paymentLinkId!)!;
  const same = async (step: string) => {
    const retry = await start(id);
    assert.equal(retry.result.step, step);
    assert.equal(retry.booking.paymentLinkId, booking.paymentLinkId);
  };
  link.txns.push({ transactionId: null, paymentId: 944922, status: "initiated", createdOn: `${m.payu.toPayuTime(new Date())}.0` });
  await same("pay"); // The student opened the page, went back and pressed Pay again.
  link.active = false;
  await same("pending"); // Off before its time: just paid, but the payment is not listed yet.
  link.active = true;
  link.expiryDate = m.payu.toPayuTime(new Date(Date.now() + 60_000));
  closing = "ignored";
  await same("pending");
  closing = "refused";
  await same("pending");
  closing = "works";
  link.expiryDate = m.payu.toPayuTime(new Date(Date.now() - 60_000));
  link.totalAmountCollected = batch.feeRupees;
  await same("pending"); // Paid, but the payment is not listed yet.
  link.totalAmountCollected = 0;
  assert.notEqual((await start(id)).booking.paymentLinkId, booking.paymentLinkId, "an expired link is safe to replace");
});

test("a link that PayU does not know is replaced", async () => {
  await reset();
  const [id] = await makeStudents(1);
  const { booking } = await start(id);
  links.delete(booking.paymentLinkId!);
  assert.equal((await start(id)).result.step, "pay");
});

test("only a successful payment of the right amount books the seat", async () => {
  await reset();
  const [id] = await makeStudents(1);
  const { booking } = await start(id);
  const invoice = booking.paymentLinkId!;
  for (const bad of [{ status: "failure" }, { status: "pending" }]) {
    pay(invoice, bad);
    assert.equal(await m.bookings.settle(booking.id, invoice), false, JSON.stringify(bad));
  }
  assert.equal((await m.bookings.getBooking(id))?.status, "created");
  const p = pay(invoice);
  links.get(invoice)!.totalAmount = batch.feeRupees + 1;
  assert.equal(await quietly(() => m.bookings.settle(booking.id, invoice)), false, "a link with another price does not count");
  links.get(invoice)!.totalAmount = batch.feeRupees;
  assert.equal(await m.bookings.settle(booking.id, invoice), true);
  assert.equal(await m.bookings.settle(booking.id, invoice), true, "safe to repeat");
  const paid = await m.bookings.getBooking(id);
  assert.equal(paid?.status, "paid");
  assert.equal(paid?.paymentId, p.transactionId);
});

test("a payment is found again after the browser closes early", async () => {
  await reset();
  const [id] = await makeStudents(1);
  const { booking } = await start(id);
  assert.equal(await m.bookings.reconcile(booking), false);
  pay(booking.paymentLinkId!);
  assert.equal((await start(id)).result.step, "paid", "trying to pay again finds the payment");
  assert.equal(await m.bookings.reconcile((await m.bookings.getBooking(id))!), true);
});

test("a refund frees the seat, and a late webhook does not take it back", async () => {
  await reset();
  const [id] = await makeStudents(1);
  const { booking } = await start(id);
  const invoice = booking.paymentLinkId!;
  pay(invoice);
  await m.bookings.settle(booking.id, invoice);
  await m.bookings.markRefunded(booking.id);
  assert.equal(await quietly(() => m.bookings.settle(booking.id, invoice)), false);
  assert.equal((await m.bookings.getBooking(id))?.status, "refunded");
  assert.notEqual((await start(id)).booking.paymentLinkId, invoice, "booking again uses a new link");
});

test("webhooks need a valid hash, and PayU has the last word", async () => {
  await reset();
  const { POST } = await import("../app/api/payu/webhook/route");
  const [id] = await makeStudents(1);
  const { booking } = await start(id);
  const invoice = booking.paymentLinkId!;
  const f = { status: "success", udf2: booking.id, udf1: invoice, email: details.email, firstname: "Asha Rao", productinfo: "Placement Accelerator", amount: "4500.00", txnid: "t1", key: "k" };
  const sign = (secret: string) =>
    createHash("sha512").update(`${secret}|${f.status}||||||||${""}|${f.udf2}|${f.udf1}|${f.email}|${f.firstname}|${f.productinfo}|${f.amount}|${f.txnid}|${f.key}`).digest("hex");
  const send = (hash: string) => POST(new Request("http://x", { method: "POST", body: new URLSearchParams({ ...f, hash }) }));
  assert.equal((await send("")).status, 400);
  assert.equal((await send(sign("wrong"))).status, 400);
  assert.equal((await send(sign("client-secret"))).status, 200);
  assert.equal((await m.bookings.getBooking(id))?.status, "created", "PayU shows no payment yet");
  pay(invoice);
  assert.equal((await send(sign("client-secret"))).status, 200);
  assert.equal((await m.bookings.getBooking(id))?.status, "paid");
  process.env.PAYU_CLIENT_SECRET = "";
  assert.equal((await send(sign(""))).status, 400, "a missing secret never passes");
  process.env.PAYU_CLIENT_SECRET = "client-secret";
});

test("PayU's return never books a seat by itself", async () => {
  const { GET, POST } = await import("../app/api/payu/return/route");
  for (const res of [GET(), POST()]) {
    assert.equal(res.status, 303);
    assert.equal(res.headers.get("location"), "/dashboard");
  }
});

test("deleting an account keeps the payment record", async () => {
  await reset();
  const [id] = await makeStudents(1);
  await m.bookings.holdSeat(id, details);
  await m.db.db.delete(m.schema.users).where(m.orm.eq(m.schema.users.id, id));
  const rows = await m.db.db.select().from(m.schema.bookings);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].userId, null);
});

test("class links must be https", async () => {
  const { classLinks } = await import("../lib/class-links");
  process.env.CLASS_URL = "javascript:alert(1)";
  process.env.WHATSAPP_GROUP_URL = "https://chat.whatsapp.com/abc";
  assert.deepEqual(classLinks(), { join: null, whatsappGroup: "https://chat.whatsapp.com/abc" });
});

test("Google ID-token claims are validated", () => {
  const { validateIdTokenClaims } = m.google;
  const now = 1_800_000_000;
  const good = { iss: "https://accounts.google.com", aud: "client-1", sub: "g-1", exp: now + 600, email: "A@Example.com", email_verified: true, name: "Ada", picture: "https://x/p.png" };
  const p = validateIdTokenClaims(good, "client-1", now);
  assert.equal(p.email, "a@example.com", "email normalised");
  assert.equal(p.emailVerified, true);
  assert.throws(() => validateIdTokenClaims({ ...good, aud: "someone-else" }, "client-1", now), /not issued for this application/);
  assert.throws(() => validateIdTokenClaims({ ...good, iss: "https://evil.example" }, "client-1", now), /issuer/);
  assert.throws(() => validateIdTokenClaims({ ...good, exp: now - 3600 }, "client-1", now), /expired/);
  assert.equal(validateIdTokenClaims({ ...good, picture: "http://insecure" }, "client-1", now).picture, null);
});

test("Google sign-in creates, reuses and safely links accounts", async () => {
  const { upsertGoogleUser } = m.google;
  const { users, sessions, oauthAccounts } = m.schema;
  const { eq } = m.orm;
  const base = { emailVerified: true, name: "New Learner", picture: null };

  // New user
  const created = await upsertGoogleUser({ ...base, sub: "g-new", email: "new@gmail.test" });
  assert.equal(created.isNew, true);
  const [u] = await m.db.db.select().from(users).where(eq(users.id, created.userId));
  assert.equal(u.passwordHash, null);
  assert.equal(u.role, "student", "Google users never get elevated roles");
  assert.ok(u.emailVerifiedAt);

  // Same Google account again -> same user
  const again = await upsertGoogleUser({ ...base, sub: "g-new", email: "new@gmail.test" });
  assert.deepEqual(again, { userId: created.userId, isNew: false });

  // Pre-hijacking protection: an unverified password account with the victim's email
  const attacker = crypto.randomUUID();
  await m.db.db.insert(users).values({ id: attacker, email: "victim@gmail.test", passwordHash: "attacker-hash", role: "student" });
  await m.db.db.insert(sessions).values({ id: `s-${attacker}`, userId: attacker, expiresAt: new Date(Date.now() + 1e9) });
  const linked = await upsertGoogleUser({ ...base, sub: "g-victim", email: "victim@gmail.test" });
  assert.equal(linked.userId, attacker, "linked to the existing account");
  const [after] = await m.db.db.select().from(users).where(eq(users.id, attacker));
  assert.equal(after.passwordHash, null, "unverified password removed");
  assert.equal((await m.db.db.select().from(sessions).where(eq(sessions.userId, attacker))).length, 0, "old sessions revoked");
  assert.equal((await m.db.db.select().from(oauthAccounts).where(eq(oauthAccounts.userId, attacker))).length, 1);

  // Unverified Google emails are refused
  await assert.rejects(upsertGoogleUser({ ...base, emailVerified: false, sub: "g-x", email: "x@gmail.test" }), /not verified/);
});
