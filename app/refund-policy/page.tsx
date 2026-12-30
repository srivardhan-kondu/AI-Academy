import Link from "next/link";
import { InfoPage, InfoSection } from "@/components/info-page";
import { pageMetadata } from "@/lib/pages";
import { FEE, batch, site } from "@/lib/site";

export const metadata = pageMetadata("/refund-policy");

export default function RefundPolicyPage() {
  return (
    <InfoPage path="/refund-policy" title="Refund policy" intro={`${batch.refundRule} Once you pay the ${FEE} fee for ${site.name}, we do not return it. Last updated 29 December 2026.`}>
      <InfoSection title="What this means">
        <p>Your fee books one of {batch.seats} seats for the whole 3 months. We do not refund it if you change your mind, miss classes or stop attending.</p>
        <p>Deleting your account on this website does not cancel your seat or refund you.</p>
      </InfoSection>
      <InfoSection title="Before you pay">
        <p>Read the <Link className="link" href="/syllabus">12-week syllabus</Link>, and check that you can attend: {batch.classTime}, starting {batch.startDate}.</p>
        <p>If you are unsure about anything, <Link className="link" href="/contact">talk to us</Link> first.</p>
      </InfoSection>
      <InfoSection title="Problem with a payment?">
        <p>If money left your account but My seat does not show your booking, write to <a className="link" href={`mailto:${batch.email}`}>{batch.email}</a> with your payment ID.</p>
      </InfoSection>
    </InfoPage>
  );
}
