# Placement Accelerator

The MCC Foundation website: programme page, 12-week syllabus, seat booking with PayU, and student login with email and password or Google.

## Run it

Needs Node.js 20.9+ and a [Neon](https://neon.tech) PostgreSQL database.

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run setup                # creates the tables, and the first admin if there is none
npm run dev                  # http://localhost:3003
```

`npm test`, `npm run typecheck` and `npm run lint` check the code. Tests use a temporary database schema and a fake PayU, so they never touch real data or money.

## Change the content

| What | Where |
|---|---|
| Fee, seats, start date, class time, place, WhatsApp number, email, refund rule | `lib/site.ts` (anything still `null` shows as a highlighted placeholder) |
| Instructor role, credentials, photo, profiles, and facts not confirmed yet (certificate, recordings, language and so on) | `lib/site.ts` (`instructor` and `unconfirmed`: nothing shows until you fill it in) |
| Syllabus and the 15 algorithms | `content/programme.ts` |
| Questions and answers | `content/faq.ts` |
| Page titles, descriptions and "last updated" dates | `lib/pages.ts` (also feeds the sitemap and `llms.txt`) |

## Search engines

- Set `NEXT_PUBLIC_GA_ID` to turn on Google Analytics 4. Leave it empty to keep it off.
- After a deploy that changes content, run `npm run indexnow` to tell Bing and other IndexNow engines.
- `next.config.ts` redirects `www` and the old academy URLs.

## PayU

Payments use PayU [Payment Links](https://docs.payu.in/reference/payment-links).

1. In the PayU Dashboard open Developer > API Details. Set `PAYU_CLIENT_ID`, `PAYU_CLIENT_SECRET` and `PAYU_MERCHANT_ID`. Without all three, the site says online payment is not open yet.
2. Test and live mode have different credentials. Set `PAYU_ENV=test` with test ones. Without it the site is live and takes real money.
3. Under Developer > Webhooks add `https://<your site>/api/payu/webhook` for the event Payment > Successful.

How a booking works:

- The server sets the price and creates a payment link that takes one payment. The browser never decides the amount.
- A seat is held for 20 minutes while a student pays, and the link stops working when the hold ends. Paid and held seats together never pass the batch size when a payment starts. A payment that PayU confirms late is still accepted, so check the count if a batch fills up.
- A student has one booking and one working link, so retrying does not charge them twice.
- A seat is booked only after our server asks PayU and finds a successful payment of the right amount. The webhook covers students who close the browser early, and the "My seat" page checks again too.
- To refund, use the PayU Dashboard, then press "Mark refunded" on `/admin` to free the seat. PayU's refund callback is not signed, so the site does not act on it.
- PayU's reference is wrong in two places. The live API lists payments at `/payment-links/<invoice>/txns` (not `/transactions`), and turns a link off with `PUT` and `active: false` (not `DELETE`).

## Google login

Create an OAuth "Web application" client in Google Cloud Console with the redirect URI `<NEXT_PUBLIC_SITE_URL>/auth/google/callback`, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. In production the button is hidden until both are set.

## Class links

Set `CLASS_URL` (Google Meet or Zoom) and `WHATSAPP_GROUP_URL` (group invite). They appear on "My seat" for paid students only. Never put them in the code: this repository is public. Redeploy after changing them.

## Bookings

Log in as an admin and open `/admin` to see every booking.

## Old academy data

Tables from the earlier academy site are no longer used, but the migrations leave them in the database.
