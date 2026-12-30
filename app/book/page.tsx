import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookingForm } from "@/components/booking-form";
import { SeatLayout } from "@/components/seat-layout";
import { getCurrentUser } from "@/lib/auth/session";
import { getBooking } from "@/lib/bookings";
import { FEE, batch } from "@/lib/site";

export const metadata: Metadata = { title: "Book Your Seat", robots: { index: false } };

export default async function BookPage() {
  const user = await getCurrentUser();
  const booking = user && (await getBooking(user.id));
  if (booking?.status === "paid") redirect("/dashboard");
  const defaults: Record<string, string> = booking
    ? { fullName: booking.fullName, mobile: booking.mobile, email: booking.email, college: booking.college, yearOfStudy: booking.yearOfStudy }
    : user
      ? { fullName: user.displayName, email: user.email }
      : {};
  return (
    <SeatLayout title="Book your seat" intro="Fill in your details, then pay online. Your seat is booked once the payment goes through.">
      <div className="notice mb-8 font-normal">
        <p><strong>{FEE} in total.</strong> Classes start {batch.startDate}, {batch.classTime}, online.</p>
        <p className="mt-1"><strong>{batch.refundRule}</strong> Read the <Link className="link" href="/refund-policy">refund policy</Link> and <Link className="link" href="/terms">terms</Link> before you pay.</p>
      </div>
      <BookingForm fee={FEE} defaults={defaults} />
      <div className="mt-4 space-y-2 text-[1.0625rem]">
        {!user && <p>You log in or create an account before you pay.</p>}
        <p>You pay on the secure page of PayU.</p>
      </div>
    </SeatLayout>
  );
}
