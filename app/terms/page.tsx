import Link from "next/link";
import { InfoPage, InfoSection } from "@/components/info-page";
import { FEE_INCLUDES } from "@/content/programme";
import { pageMetadata } from "@/lib/pages";
import { FEE, batch, site } from "@/lib/site";

export const metadata = pageMetadata("/terms");

export default function TermsPage() {
  return (
    <InfoPage path="/terms" title="Terms of enrolment" intro={`These terms apply when you book a seat in ${site.name}, run by ${site.org}. Last updated 29 December 2026.`}>
      <InfoSection title="What you are booking">
        <p>One seat in a 3-month live online course. Classes run {batch.classTime}, starting {batch.startDate}.</p>
        <p>The fee is {FEE} in total and covers:</p>
        <ul className="list-disc space-y-1 pl-5">{FEE_INCLUDES.map((i) => <li key={i}>{i}</li>)}</ul>
      </InfoSection>
      <InfoSection title="When your seat is booked">
        <p>Your seat is booked once PayU confirms your payment. The batch has {batch.seats} seats. We hold a seat for a short time while you pay, but filling in the form alone does not book it.</p>
        <p>The seat is for you only. Please do not share your account or class link.</p>
      </InfoSection>
      <InfoSection title="Refunds">
        <p>{batch.refundRule} Read the <Link className="link" href="/refund-policy">refund policy</Link> before you pay.</p>
      </InfoSection>
      <InfoSection title="What we do not promise">
        <p>The course prepares you for placement tests and interviews. It does not guarantee a job, an interview or a salary. We are not partnered with the companies named on this website.</p>
      </InfoSection>
      <InfoSection title="Questions">
        <p>If anything here is unclear, <Link className="link" href="/contact">contact us</Link> before you book.</p>
      </InfoSection>
    </InfoPage>
  );
}
