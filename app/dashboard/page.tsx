import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { Fact } from "@/components/fact";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppLink } from "@/components/whatsapp-link";
import { requireUser } from "@/lib/auth/session";
import { getBooking, reconcile } from "@/lib/bookings";
import { classLinks } from "@/lib/class-links";
import { FEE, batch, site } from "@/lib/site";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "My seat", robots: { index: false } };

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  let booking = await getBooking(user.id);
  if (booking?.status === "created" && booking.paymentLinkId) {
    // The browser may have closed before the payment was confirmed, so ask PayU.
    const paid = await reconcile(booking).catch((e) => {
      console.error("[booking]", e instanceof Error ? e.message : e);
      return false;
    });
    if (paid) booking = await getBooking(user.id);
  }
  const paid = booking?.status === "paid" ? booking : null;
  // The links reach the browser only when the seat is paid for.
  const links = paid && classLinks();

  return (
    <>
      <SiteHeader book={false} />
      <main id="main">
        <section className="bg-orange">
          <div className="wrap py-14">
            <p className="text-[1.25rem] font-bold">{user.displayName}</p>
            <h1 className="display mt-3 text-[4.25rem] md:text-[7rem]">{paid ? "Your seat is booked" : "No seat booked yet"}</h1>
            <p className="mt-4 max-w-[43rem] text-[1.25rem] font-medium">
              {paid
                ? `You are one of the ${batch.seats} students in the ${site.name} batch.`
                : booking?.status === "refunded"
                  ? "Your payment was refunded, so your seat was released."
                  : booking
                    ? "We have your details, but no payment yet. If you have just paid, wait a minute and reload this page before you try again."
                    : `${FEE} for all 3 months. Only ${batch.seats} students in the batch.`}
            </p>
            {links && (links.join || links.whatsappGroup) && (
              <div className="mt-7 flex flex-wrap gap-3.5">
                {links.join && <a href={links.join} target="_blank" rel="noopener noreferrer" className="btn btn-dark">Join class</a>}
                {links.whatsappGroup && <a href={links.whatsappGroup} target="_blank" rel="noopener noreferrer" className="btn btn-line">Join the WhatsApp group</a>}
              </div>
            )}
            {links && !links.join && <p className="mt-4 text-[1.25rem] font-semibold">Your class link will appear here before classes start.</p>}
            {!paid && <Link href="/book" className="btn btn-dark mt-7">{booking?.status === "created" ? "Finish booking" : "Book your seat"}</Link>}
          </div>
        </section>
        {paid && (
          <section className="wrap grid gap-x-16 gap-y-12 pt-16 md:grid-cols-2">
            <Facts
              title="Your batch"
              rows={[
                ["Starts", <Fact key="s" value={batch.startDate} placeholder="START DATE" />],
                ["Class time", <Fact key="c" value={batch.classTime} placeholder="DAYS AND TIME" />],
                ["Where", <Fact key="w" value={batch.where} placeholder="ONLINE OR ADDRESS" />],
                ["Talk to us", <WhatsAppLink key="p" />],
              ]}
            />
            <Facts
              title="Your payment"
              rows={[
                ["Paid", `₹${(paid.amountPaise / 100).toLocaleString("en-IN")}`],
                ["Date", paid.paidAt ? formatDate(paid.paidAt) : ""],
                ["Payment ID", paid.paymentId],
                ["Booked for", `${paid.fullName}, ${paid.college}`],
              ]}
            />
          </section>
        )}
        <div className="wrap flex flex-wrap gap-3.5 py-16">
          <Link href="/syllabus" className="btn btn-line">See the syllabus</Link>
          <Link href="/account" className="btn btn-line">Account</Link>
          {user.role === "admin" && <Link href="/admin" className="btn btn-line">All bookings</Link>}
          <form action={signOut}><button className="btn btn-line">Log out</button></form>
        </div>
      </main>
      <SiteFooter book={false} />
    </>
  );
}

function Facts({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  return (
    <div>
      <h2 className="display text-[2.5rem]">{title}</h2>
      <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 border-t-2 border-ink pt-5">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-bold">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
