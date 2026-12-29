"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { confirmPayment, startBooking, type StartResult } from "@/app/actions/booking";
import { Field } from "@/components/ui/form";
import { YEARS } from "@/lib/years";

type CheckoutResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open(): void };
  }
}

const DRAFT = "booking-draft";

export function BookingForm({ fee, title, org, defaults }: { fee: string; title: string; org: string; defaults: Record<string, string> }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ message: string; errors?: Record<string, string> } | null>(null);

  // Put back what the student typed before we sent them to log in.
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT) ?? "{}") as Record<string, string>;
      for (const [name, value] of Object.entries(draft)) {
        const el = form.current?.elements.namedItem(name);
        if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) el.value = value;
      }
    } catch {
      // Storage can be blocked; the form still works without a draft.
    }
  }, []);

  const saveDraft = (data: FormData) => {
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(data)));
    } catch {}
  };
  const finish = () => {
    try {
      sessionStorage.removeItem(DRAFT);
    } catch {}
    router.push("/dashboard");
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setProblem(null);
    setBusy("Please wait…");
    let result: StartResult;
    try {
      result = await startBooking(data);
    } catch {
      result = { step: "error", message: "We could not reach the server. You have not been charged. Please try again." };
    }
    if (result.step === "login") {
      saveDraft(data);
      return router.push("/signup?next=/book");
    }
    if (result.step === "paid") return finish();
    if (result.step === "error") {
      setBusy(null);
      return setProblem(result);
    }
    if (!window.Razorpay) {
      setBusy(null);
      return setProblem({ message: "The payment page did not load. Check your connection, turn off any ad blocker for this site, and try again." });
    }
    new window.Razorpay({
      key: result.key,
      order_id: result.orderId,
      amount: result.amount,
      currency: "INR",
      name: org,
      description: title,
      prefill: result.prefill,
      timeout: result.timeout,
      theme: { color: "#1c0c07" },
      handler: async (r: CheckoutResponse) => {
        setBusy("Confirming your payment…");
        // If this call fails the dashboard and the webhook still pick the payment up.
        await confirmPayment(r.razorpay_order_id, r.razorpay_payment_id, r.razorpay_signature).catch(() => false);
        finish();
      },
      modal: {
        ondismiss: () => {
          setBusy(null);
          setProblem({ message: "The payment was not finished. Your details are still here, so you can try again." });
        },
      },
    }).open();
  }

  const err = problem?.errors ?? {};
  return (
    <form ref={form} onSubmit={onSubmit} noValidate>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <div className="grid gap-x-6 gap-y-8 border-b-2 border-ink pb-7 sm:grid-cols-2">
        <Field label="Full name" name="fullName" autoComplete="name" required maxLength={100} defaultValue={defaults.fullName} error={err.fullName} />
        <Field label="Mobile number" name="mobile" type="tel" autoComplete="tel" required defaultValue={defaults.mobile} error={err.mobile} />
        <Field label="Email" name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={defaults.email} error={err.email} />
        <Field label="College" name="college" autoComplete="organization" required maxLength={150} defaultValue={defaults.college} error={err.college} />
        <div>
          <label htmlFor="yearOfStudy" className="label">Year of study</label>
          <select id="yearOfStudy" name="yearOfStudy" className="input" defaultValue={defaults.yearOfStudy ?? "Final year"}>
            {YEARS.map((y) => <option key={y}>{y}</option>)}
          </select>
          {err.yearOfStudy && <p className="field-error">{err.yearOfStudy}</p>}
        </div>
      </div>
      {problem && <p role="alert" className="notice mt-6">{problem.message}</p>}
      <button type="submit" disabled={busy !== null} className="btn btn-dark mt-6 min-h-[4.125rem] px-8">{busy ?? `Pay ${fee}`}</button>
    </form>
  );
}
