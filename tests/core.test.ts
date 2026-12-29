/**
 * Booking, payment and login rules. Run with `npm test`. Razorpay is faked: no real calls.
 * Each run uses a throwaway Postgres schema in the Neon database (dropped afterwards),
 * so real data is never touched.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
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
  razorpay: typeof import("../lib/razorpay");
  orm: typeof import("drizzle-orm");
  google: typeof import("../lib/auth/google");
};
let m: Mods;

/* A tiny in-memory Razorpay. */
type Pay = import("../lib/razorpay").RazorpayPayment;
const orders = new Map<string, { id: string; amount: number; currency: string; status: string }>();
const payments = new Map<string, Pay>();
let created = 0;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input);
  assert.ok(url.startsWith("https://api.razorpay.com/v1/"), `unexpected request to ${url}`);
  const [, kind, id, action] = new URL(url).pathname.split("/").slice(1);
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  if (kind === "orders" && init?.method === "POST") {
    const order = { id: `order_${++created}`, status: "created", ...JSON.parse(String(init.body)) };
    orders.set(order.id, order);
    return json(order);
  }
  if (kind === "orders" && action === "payments") return json({ items: [...payments.values()].filter((p) => p.order_id === id) });
  const found = kind === "orders" ? orders.get(id) : payments.get(id);
  if (!found) return json({ error: { description: "The id provided does not exist" } }, 400);
  if (action === "capture") found.status = "captured";
  return json(found);
}) as typeof fetch;

before(async () => {
  process.env.RAZORPAY_KEY_ID = "rzp_test_x";
  process.env.RAZORPAY_KEY_SECRET = "key-secret";
  process.env.RAZORPAY_WEBHOOK_SECRET = "hook-secret";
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
    razorpay: await import("../lib/razorpay"),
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
function pay(orderId: string, extra: Partial<Pay> = {}): Pay {
  const p: Pay = { id: `pay_${crypto.randomUUID()}`, order_id: orderId, amount: 450000, currency: "INR", status: "captured", ...extra };
  payments.set(p.id, p);
  return p;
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

test("a retry reuses the same order, so a student cannot pay twice", async () => {
  await reset();
  const [id] = await makeStudents(1);
  const first = await m.bookings.ensureOrder((await m.bookings.holdSeat(id, details))!);
  assert.equal(first.amount, 450000, "charged in paise");
  const again = await m.bookings.ensureOrder((await m.bookings.holdSeat(id, details))!);
  assert.equal(again.id, first.id);
  // Two tabs at the same moment also end up with one order.
  const [other] = await makeStudents(1);
  const b = (await m.bookings.holdSeat(other, details))!;
  const [x, y] = await Promise.all([m.bookings.ensureOrder(b), m.bookings.ensureOrder(b)]);
  assert.equal(x.id, y.id);
});

test("only a captured payment for the right order and amount books the seat", async () => {
  await reset();
  const [id] = await makeStudents(1);
  const order = await m.bookings.ensureOrder((await m.bookings.holdSeat(id, details))!);
  const log = console.error;
  console.error = () => {};
  for (const bad of [{ status: "failed" as const }, { amount: 100 }, { currency: "USD" }, { order_id: "order_other" }, { amount: 100, status: "authorized" as const }]) {
    const p = pay(order.id, bad);
    assert.equal(await m.bookings.settlePayment(p.id), false, JSON.stringify(bad));
    assert.equal(payments.get(p.id)?.status, bad.status ?? "captured", "a payment that does not match is never captured");
    payments.delete(p.id);
  }
  console.error = log;
  assert.equal((await m.bookings.getBooking(id))?.status, "created");

  const p = pay(order.id, { status: "authorized" });
  assert.equal(await m.bookings.settlePayment(p.id), true);
  assert.equal(payments.get(p.id)?.status, "captured", "authorised payments are captured");
  assert.equal(await m.bookings.settlePayment(p.id), true, "safe to repeat");
  const booking = await m.bookings.getBooking(id);
  assert.equal(booking?.status, "paid");
  assert.equal(booking?.razorpayPaymentId, p.id);
});

test("a payment is found again after the browser closes early", async () => {
  await reset();
  const [id] = await makeStudents(1);
  const order = await m.bookings.ensureOrder((await m.bookings.holdSeat(id, details))!);
  assert.equal(await m.bookings.reconcile((await m.bookings.getBooking(id))!), false);
  pay(order.id);
  assert.equal(await m.bookings.reconcile((await m.bookings.getBooking(id))!), true);
});

test("a refund frees the seat, and a late webhook does not take it back", async () => {
  await reset();
  const [id] = await makeStudents(1);
  const order = await m.bookings.ensureOrder((await m.bookings.holdSeat(id, details))!);
  const p = pay(order.id);
  await m.bookings.recordPayment(p);
  await m.bookings.markRefunded(p.id);
  const log = console.error;
  console.error = () => {};
  await m.bookings.recordPayment(p);
  console.error = log;
  assert.equal((await m.bookings.getBooking(id))?.status, "refunded");
  const retry = await m.bookings.ensureOrder((await m.bookings.holdSeat(id, details))!);
  assert.notEqual(retry.id, order.id, "booking again uses a new order");
});

test("webhooks need a valid signature", async () => {
  await reset();
  const { POST } = await import("../app/api/razorpay/webhook/route");
  const [id] = await makeStudents(1);
  const order = await m.bookings.ensureOrder((await m.bookings.holdSeat(id, details))!);
  const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: pay(order.id) } } });
  const send = (signature: string) => POST(new Request("http://x", { method: "POST", body, headers: { "x-razorpay-signature": signature } }));
  assert.equal((await send("0".repeat(64))).status, 400);
  assert.equal((await send("")).status, 400);
  assert.equal((await m.bookings.getBooking(id))?.status, "created");
  assert.equal((await send(createHmac("sha256", "hook-secret").update(body).digest("hex"))).status, 200);
  assert.equal((await m.bookings.getBooking(id))?.status, "paid");
});

test("checkout signatures are checked, and a missing secret never passes", () => {
  const { validCheckoutSignature, validWebhookSignature } = m.razorpay;
  const good = createHmac("sha256", "key-secret").update("order_1|pay_1").digest("hex");
  assert.equal(validCheckoutSignature("order_1", "pay_1", good), true);
  assert.equal(validCheckoutSignature("order_1", "pay_2", good), false);
  delete process.env.RAZORPAY_WEBHOOK_SECRET;
  assert.equal(validWebhookSignature("x", createHmac("sha256", "").update("x").digest("hex")), false);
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
