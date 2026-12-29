import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BookingForm } from "@/components/booking-form";
import { Fact } from "@/components/fact";
import { SeatLayout } from "@/components/seat-layout";
import { getCurrentUser } from "@/lib/auth/session";
import { getBooking } from "@/lib/bookings";
import { FEE, batch, site } from "@/lib/site";

export const metadata: Metadata = { title: "Book your seat" };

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
      <BookingForm fee={FEE} title={site.name} org={site.org} defaults={defaults} />
      <div className="mt-4 space-y-2 text-[1.0625rem]">
        {!user && <p>You log in or create an account before you pay.</p>}
        <p>You pay on the secure page of Razorpay.</p>
        <p>Refunds: <Fact value={batch.refundRule} placeholder="YOUR REFUND RULE" /></p>
      </div>
    </SeatLayout>
  );
}
