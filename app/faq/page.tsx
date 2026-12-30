import Link from "next/link";
import { InfoPage, InfoSection } from "@/components/info-page";
import { FAQ } from "@/content/faq";
import { pageMetadata } from "@/lib/pages";

export const metadata = pageMetadata("/faq");

// The FAQPage structured data is on the home page only: the same questions should be marked up once.
export default function FaqPage() {
  return (
    <InfoPage path="/faq" title="Questions and answers" intro="Everything students ask before they book a seat in the live DSA placement course.">
      {FAQ.map((group) => (
        <InfoSection key={group.title} title={group.title}>
          {group.items.map((i) => (
            <div key={i.q}>
              <h3 className="text-[1.25rem] font-bold leading-[1.3]">{i.q}</h3>
              <p className="mt-1">{i.a}</p>
            </div>
          ))}
        </InfoSection>
      ))}
      <p>Did we miss your question? <Link className="link" href="/contact">Ask us on WhatsApp or by email</Link>.</p>
    </InfoPage>
  );
}
