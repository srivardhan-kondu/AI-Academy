import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth-forms";
import { AuthError, GoogleSignInButton } from "@/components/google-sign-in";
import { SeatLayout } from "@/components/seat-layout";
import { showGoogleButton } from "@/lib/auth/google";
import { getCurrentUser } from "@/lib/auth/session";
import { safeNext } from "@/lib/utils";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next, error } = await searchParams;
  const nextPath = safeNext(next) ?? undefined;
  if (await getCurrentUser()) redirect(nextPath ?? "/dashboard");
  return (
    <SeatLayout title="Create account" intro={nextPath === "/book" ? "One quick step, then you can pay. Your booking details are saved." : undefined}>
      <div className="max-w-md">
        <AuthError code={typeof error === "string" ? error : undefined} />
        {showGoogleButton() && <GoogleSignInButton next={nextPath} />}
        <SignupForm next={nextPath} />
      </div>
    </SeatLayout>
  );
}
