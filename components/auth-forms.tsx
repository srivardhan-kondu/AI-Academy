"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, signUp } from "@/app/actions/auth";
import { Field, FormMessage, SubmitButton } from "@/components/ui/form";

const withNext = (path: string, next?: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signIn, null);
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email" name="email" type="email" required autoComplete="email" />
      <Field label="Password" name="password" type="password" required autoComplete="current-password" />
      <FormMessage state={state} />
      <SubmitButton pendingText="Logging in…">Log in</SubmitButton>
      <p>New here? <Link href={withNext("/signup", next)} className="link">Create an account</Link></p>
    </form>
  );
}

export function SignupForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signUp, null);
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Full name" name="displayName" required maxLength={80} autoComplete="name" error={state?.errors?.displayName} />
      <Field label="Email" name="email" type="email" required autoComplete="email" error={state?.errors?.email} />
      <Field label="Password" name="password" type="password" required minLength={10} autoComplete="new-password" hint="At least 10 characters." error={state?.errors?.password} />
      <FormMessage state={state} />
      <SubmitButton pendingText="Creating account…">Create account</SubmitButton>
      <p>Already have an account? <Link href={withNext("/login", next)} className="link">Log in</Link></p>
    </form>
  );
}
