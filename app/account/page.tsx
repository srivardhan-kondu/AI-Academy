import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { changePassword, deleteAccount } from "@/app/actions/profile";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ActionForm, Field, SubmitButton } from "@/components/ui/form";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const [row] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id));
  const hasPassword = Boolean(row?.passwordHash);
  return (
    <>
      <SiteHeader book={false} />
      <main id="main" className="wrap pb-24 pt-5">
        <h1 className="display text-[4.25rem] md:text-[6rem]">Account</h1>
        <p className="mt-3 break-words text-[1.25rem] font-medium">{user.email}</p>
        <div className="mt-12 grid gap-x-16 gap-y-14 md:grid-cols-2">
          <section className="border-t-2 border-ink pt-6">
            <h2 className="display text-[2.5rem]">{hasPassword ? "Change password" : "Set a password"}</h2>
            {!hasPassword && <p className="mt-2">You log in with Google. Add a password if you also want to log in with your email.</p>}
            <ActionForm action={changePassword} className="mt-6 space-y-6">
              {hasPassword && <Field label="Current password" name="current" type="password" required autoComplete="current-password" />}
              <Field label="New password" name="next" type="password" required minLength={10} autoComplete="new-password" hint="At least 10 characters." />
              <SubmitButton>Save password</SubmitButton>
            </ActionForm>
          </section>
          <section className="border-t-2 border-ink pt-6">
            <h2 className="display text-[2.5rem]">Delete account</h2>
            <p className="mt-2">This removes your login for good. If you have paid, we keep the payment record. Deleting your account does not cancel your seat or refund you.</p>
            <ActionForm action={deleteAccount} className="mt-6 space-y-6">
              {hasPassword && <Field label="Password" id="delete-password" name="password" type="password" required autoComplete="current-password" />}
              <Field label="Type DELETE to confirm" name="confirm" required autoComplete="off" />
              <SubmitButton className="btn btn-line" pendingText="Deleting…">Delete my account</SubmitButton>
            </ActionForm>
          </section>
        </div>
      </main>
      <SiteFooter book={false} />
    </>
  );
}
