"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { markRefunded } from "@/lib/bookings";

/** Records a refund made in the PayU Dashboard and frees the seat. It does not move any money. */
export async function refundBooking(bookingId: string) {
  await requireAdmin();
  await markRefunded(bookingId);
  revalidatePath("/admin");
}
