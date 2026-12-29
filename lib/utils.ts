import clsx, { type ClassValue } from "clsx";

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

export const formatDate = (d: Date) => new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(d);

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3003";

/** Only same-site paths may be used as a destination after signing in. */
export function safeNext(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;
  // Browsers treat "\" as "/", so "/\evil.com" would leave the site.
  if (/^\/[/\\]/.test(value) || /[\u0000-\u001f]/.test(value)) return null;
  return value;
}
