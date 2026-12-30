import type { FaqItem } from "@/content/faq";
import { getPage, type PagePath } from "@/lib/pages";
import { batch, instructor, site } from "@/lib/site";
import { siteUrl } from "@/lib/utils";

/** Structured data. Only state what the page also shows, and no ratings until real reviews are on the page. */
const url = (path: string) => new URL(path, siteUrl()).toString();
const ORG_ID = url("/#organization");
const PERSON_ID = url("/about#instructor");

export const organizationSchema = () => ({
  "@type": "Organization",
  "@id": ORG_ID,
  name: site.org,
  url: url("/"),
  logo: url("/apple-icon"),
  contactPoint: { "@type": "ContactPoint", contactType: "admissions", telephone: `+91${batch.whatsapp}`, email: batch.email },
});

export const personSchema = () => ({
  "@type": "Person",
  "@id": PERSON_ID,
  name: instructor.name,
  url: url("/about"),
  worksFor: { "@id": ORG_ID },
  ...(instructor.role && { jobTitle: instructor.role }),
  ...(instructor.photo && { image: url(instructor.photo) }),
  ...(instructor.profiles.length > 0 && { sameAs: instructor.profiles.map((p) => p.url) }),
});

export const courseSchema = () => ({
  "@type": "Course",
  "@id": url("/#course"),
  name: `${site.name} — Live DSA Placement Course`,
  description: site.summary,
  url: url("/"),
  provider: { "@id": ORG_ID },
  hasCourseInstance: {
    "@type": "CourseInstance",
    courseMode: "Online",
    startDate: batch.startsOn,
    instructor: { "@id": PERSON_ID },
    courseSchedule: {
      "@type": "Schedule",
      repeatFrequency: "P1W",
      repeatCount: batch.schedule.weeks,
      byDay: batch.schedule.days.map((d) => `https://schema.org/${d}`),
      startTime: batch.schedule.from,
      endTime: batch.schedule.to,
      scheduleTimezone: batch.schedule.timezone,
    },
  },
  offers: {
    "@type": "Offer",
    category: "Paid",
    price: String(batch.feeRupees),
    priceCurrency: "INR",
    availability: "https://schema.org/InStock",
    url: url("/book"),
  },
});

export const faqSchema = (items: FaqItem[]) => ({
  "@type": "FAQPage",
  mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
});

export const breadcrumbSchema = (path: PagePath) => ({
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: url("/") },
    { "@type": "ListItem", position: 2, name: getPage(path).label, item: url(path) },
  ],
});
