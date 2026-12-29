"use client";

import { useActionState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

export type ActionState = { ok?: boolean; message?: string; errors?: Record<string, string> } | null;

export function SubmitButton({
  children,
  className = "btn btn-dark",
  pendingText = "Saving…",
}: {
  children: ReactNode;
  className?: string;
  pendingText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

/** A form wired to a server action that returns `ActionState` for inline feedback. */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {children}
      <FormMessage state={state} />
    </form>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  if (!state?.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className="notice mt-4">
      {state.message}
    </p>
  );
}

/** A labelled input that shows its own error underneath. */
export function Field({ label, error, hint, ...input }: { label: string; error?: string; hint?: string } & ComponentProps<"input">) {
  const note = error ?? hint;
  const id = input.id ?? input.name;
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input {...input} id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={note ? `${id}-note` : undefined} />
      {note && <p id={`${id}-note`} className={error ? "field-error" : "mt-2 text-base"}>{note}</p>}
    </div>
  );
}
