import Link from "next/link";
import { InfoPage, InfoSection } from "@/components/info-page";
import { WhatsAppLink } from "@/components/whatsapp-link";
import { pageMetadata } from "@/lib/pages";
import { organizationSchema } from "@/lib/schema-org";
import { batch, site, unconfirmed } from "@/lib/site";

export const metadata = pageMetadata("/contact");

export default function ContactPage() {
  return (
    <InfoPage path="/contact" title="Contact us" intro="Not sure if the course is right for you? Talk to us before you book." schema={[organizationSchema()]}>
      <InfoSection title="WhatsApp"><p><WhatsAppLink /></p></InfoSection>
      <InfoSection title="Email"><p><a className="link tap" href={`mailto:${batch.email}`}>{batch.email}</a></p></InfoSection>
      <InfoSection title="Who we are">
        <p>{site.name} is run by {site.org}.</p>
        {unconfirmed.city && <p>{unconfirmed.city}</p>}
        {unconfirmed.responseTime && <p>{unconfirmed.responseTime}</p>}
      </InfoSection>
      <InfoSection title="Already booked?">
        <p>Your class link and payment details are on <Link className="link" href="/dashboard">My seat</Link>. If something looks wrong, send us your payment ID.</p>
      </InfoSection>
    </InfoPage>
  );
}
