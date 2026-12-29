import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { AuthError, GoogleSignInButton } from "@/components/google-sign-in";
import { SeatLayout } from "@/components/seat-layout";
import { showGoogleButton } from "@/lib/auth/google";
import { getCurrentUser } from "@/lib/auth/session";
import { safeNext } from "@/lib/utils";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  const nextPath = safeNext(next) ?? undefined;
  if (await getCurrentUser()) redirect(nextPath ?? "/dashboard");
  return (
    <SeatLayout title="Log in" intro={nextPath === "/book" ? "One quick step, then you can pay. Your booking details are saved." : undefined}>
      <div className="max-w-md">
        <AuthError code={typeof error === "string" ? error : undefined} />
        {showGoogleButton() && <GoogleSignInButton next={nextPath} />}
        <LoginForm next={nextPath} />
      </div>
    </SeatLayout>
  );
}
