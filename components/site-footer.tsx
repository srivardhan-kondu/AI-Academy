import Link from "next/link";
import { WhatsAppLink } from "@/components/whatsapp-link";
import { batch, instructor, site, unconfirmed } from "@/lib/site";

const LINKS = [
  { href: "/", label: "Live DSA placement course" },
  { href: "/syllabus", label: "12-week syllabus" },
  { href: "/about", label: "About the instructor" },
  { href: "/faq", label: "Questions and answers" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/refund-policy", label: "Refund policy" },
];

export function SiteFooter({ book = true }: { book?: boolean }) {
  return (
    <footer className="bg-ink text-white">
      <div className="wrap grid gap-x-12 gap-y-9 py-12 md:grid-cols-2 lg:grid-cols-[1fr_1.3fr_auto]">
        <div>
          <p className="display text-[2.5rem]">{site.name}</p>
          <p className="mt-2 font-bold">{site.org}</p>
          <p>Taught by {instructor.name}</p>
          {unconfirmed.city && <p>{unconfirmed.city}</p>}
          {book && <Link href="/book" className="btn btn-orange mt-6">Book your seat</Link>}
        </div>
        <nav aria-label="Footer" className="grid content-start gap-x-8 sm:grid-cols-2">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="navlink">{l.label}</Link>
          ))}
        </nav>
        <div>
          <p className="py-2 font-bold">Talk to us before you book</p>
          <p><WhatsAppLink /></p>
          <p><a className="link tap" href={`mailto:${batch.email}`}>{batch.email}</a></p>
          {instructor.profiles.map((p) => (
            <p key={p.url}><a className="link tap" href={p.url} target="_blank" rel="me noopener noreferrer">{p.label}</a></p>
          ))}
        </div>
      </div>
    </footer>
  );
}
