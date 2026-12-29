# Placement Accelerator

The MCC Foundation website: programme page, 12-week syllabus, seat booking with Razorpay, and student login with email and password or Google.

## Run it

Needs Node.js 20.9+ and a [Neon](https://neon.tech) PostgreSQL database.

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run setup                # creates the tables, and the first admin if there is none
npm run dev                  # http://localhost:3003
```

`npm test`, `npm run typecheck` and `npm run lint` check the code. Tests use a temporary database schema and a fake Razorpay, so they never touch real data or money.

## Change the content

| What | Where |
|---|---|
| Fee, seats, start date, class time, place, WhatsApp number, email, refund rule | `lib/site.ts` (anything still `null` shows as a highlighted placeholder) |
| Syllabus, the 15 algorithms, questions | `content/programme.ts` |

## Razorpay

1. In the Razorpay Dashboard create API keys, and set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Use test keys first.
2. Add a webhook to `https://<your site>/api/razorpay/webhook` with the events `payment.authorized`, `payment.captured`, `order.paid` and `refund.processed`. Set its secret as `RAZORPAY_WEBHOOK_SECRET`.

How a booking works:

- The server sets the price and creates the order. The browser never decides the amount.
- A seat is held for 20 minutes while a student pays. Paid and held seats together never pass the batch size when a payment starts. A payment that Razorpay confirms after its hold has ended is still accepted, so check the count if a batch fills up.
- A student has one booking and one open order, so retrying cannot charge them twice.
- A seat is booked only after Razorpay confirms a captured payment. The webhook covers students who close the browser early, and the "My seat" page checks again too.
- Refund from the Razorpay Dashboard. A full refund frees the seat.

## Google login

Create an OAuth "Web application" client in Google Cloud Console with the redirect URI `<NEXT_PUBLIC_SITE_URL>/auth/google/callback`, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. In production the button is hidden until both are set.

## Class links

Set `CLASS_URL` (Google Meet or Zoom) and `WHATSAPP_GROUP_URL` (group invite). They appear on "My seat" for paid students only. Never put them in the code: this repository is public. Redeploy after changing them.

## Bookings

Log in as an admin and open `/admin` to see every booking.

## Old academy data

Tables from the earlier academy site are no longer used, but the migrations leave them in the database.
