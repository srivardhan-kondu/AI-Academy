"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { requireUser, destroySession } from "@/lib/auth/session";
import { verifyPassword, hashPassword } from "@/lib/auth/password";
import { rateLimit } from "@/lib/rate-limit";
import type { ActionState } from "@/components/ui/form";

export async function changePassword(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!rateLimit(`pw:${user.id}`, 5, 15 * 60_000)) return { message: "Too many attempts. Try again later." };
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (next.length < 10) return { message: "New password must be at least 10 characters." };
  const row = (await db.select().from(users).where(eq(users.id, user.id)))[0];
  if (!row) return { message: "Account not found." };
  // Google-only accounts have no password yet; their active session is the proof of identity.
  if (row.passwordHash && !(await verifyPassword(current, row.passwordHash))) return { message: "Current password is incorrect." };
  await db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, user.id));
  return { ok: true, message: row.passwordHash ? "Password updated." : "Password set. You can now also log in with your email and password." };
}

/** Deletes the account. A booking is kept as a payment record, no longer linked to a user. */
export async function deleteAccount(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (String(formData.get("confirm") ?? "") !== "DELETE") return { message: 'Type DELETE to confirm.' };
  const row = (await db.select().from(users).where(eq(users.id, user.id)))[0];
  if (!row) return { message: "Account not found." };
  if (row.passwordHash && !(await verifyPassword(String(formData.get("password") ?? ""), row.passwordHash))) return { message: "Password is incorrect." };
  if (row.role === "admin") {
    const admins = (await db.select({ id: users.id }).from(users).where(eq(users.role, "admin")));
    if (admins.length <= 1) return { message: "You are the only administrator. Promote another admin before deleting this account." };
  }
  await destroySession();
  await db.delete(users).where(eq(users.id, user.id));
  redirect("/");
}
