import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { site } from "@/lib/site";

export async function SiteHeader({ links, book = false }: { links: { href: string; label: string }[]; book?: boolean }) {
  const user = await getCurrentUser();
  return (
    <header className="wrap flex flex-wrap items-center justify-between gap-x-7 gap-y-3 py-4 md:min-h-[5.125rem]">
      <Link href="/" className="py-2 text-[1.25rem] font-bold">{site.org}</Link>
      <nav aria-label="Main" className="flex flex-wrap items-center gap-x-7 gap-y-2">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="navlink">{l.label}</Link>
        ))}
        <Link href={user ? "/dashboard" : "/login"} className="navlink">{user ? "My seat" : "Log in"}</Link>
        {book && <Link href="/book" className="btn btn-dark btn-sm">Book your seat</Link>}
      </nav>
    </header>
  );
}
