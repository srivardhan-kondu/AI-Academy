import { GA_ID } from "@/components/google-analytics";
import { InfoPage, InfoSection } from "@/components/info-page";
import { pageMetadata } from "@/lib/pages";
import { batch, site } from "@/lib/site";

export const metadata = pageMetadata("/privacy");

export default function PrivacyPage() {
  return (
    <InfoPage path="/privacy" title="Privacy policy" intro={`What ${site.org} collects on this website, and why. Last updated 29 December 2026.`}>
      <InfoSection title="Your account">
        <p>When you create an account we store your name, your email address and a scrambled (hashed) form of your password. We never store the password itself.</p>
        <p>If you log in with Google, we receive your name, email address, profile picture link and Google account ID. We do not receive your Google password.</p>
      </InfoSection>
      <InfoSection title="Your booking">
        <p>When you book a seat we store your full name, mobile number, email address, college and year of study. We use them to manage your seat and to contact you about the course.</p>
        <p>PayU takes the payment. We send PayU your name, email address and mobile number. You enter your card or bank details with PayU, and we never see them. We store the amount, date, payment ID and status.</p>
      </InfoSection>
      <InfoSection title="Cookies and visits">
        <p>We set a cookie that keeps you logged in for up to 30 days. Logging in with Google also sets short-lived cookies that protect the login. While you book, your browser keeps what you typed so you do not lose it when you log in.</p>
        <p>We use Vercel Web Analytics to count page visits{GA_ID ? ", and Google Analytics, which sets its own cookies, to understand how visitors use the site" : ""}. We use your IP address for a short time to limit repeated login attempts.</p>
      </InfoSection>
      <InfoSection title="Services we use">
        <p>Vercel hosts the website, Neon hosts the database, PayU takes payments and Google provides the optional Google login. Each handles the data it needs for that job.</p>
      </InfoSection>
      <InfoSection title="Deleting your data">
        <p>You can delete your account from the Account page. This removes your login and profile. If you have booked, we keep the booking and payment record.</p>
        <p>To ask what we hold about you, or to correct it, write to <a className="link" href={`mailto:${batch.email}`}>{batch.email}</a>.</p>
      </InfoSection>
    </InfoPage>
  );
}
