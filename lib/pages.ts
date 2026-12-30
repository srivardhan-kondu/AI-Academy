import type { Metadata } from "next";
import { FEE, batch, instructor, site } from "@/lib/site";

export type PublicPage = { path: string; label: string; title: string; description: string; updated: string };

/**
 * Every page search engines should list. Metadata, the sitemap and llms.txt all come
 * from here. Change `updated` when the content of a page really changes.
 */
export const PAGES = [
  {
    path: "/",
    label: "Course home",
    title: `Live DSA Placement Course in India — 15 Algorithms, SQL & AI Projects | ${site.name}`,
    description: `3-month live online DSA course for placements: 15 algorithms, SQL, aptitude, 2 AI projects and 3 mock interviews. ${batch.seats} students only, ${FEE}. Starts ${batch.startDateShort}.`,
    updated: "2026-12-29",
  },
  {
    path: "/syllabus",
    label: "12-week syllabus",
    title: `12-Week DSA + SQL + AI Projects Syllabus | ${site.name}`,
    description: `Week-by-week syllabus: 15 DSA patterns, SQL to window functions, aptitude, 2 AI projects and a full mock placement drive in 12 weeks. Starts ${batch.startDateShort}.`,
    updated: "2026-12-29",
  },
  {
    path: "/about",
    label: "About the instructor",
    title: `About ${instructor.name}${instructor.role ? ` — ${instructor.role}` : ""} | ${site.name}`,
    description: `${instructor.name} teaches ${site.name}, a live online DSA placement course. See how the classes work and why the course covers 15 algorithms.`,
    updated: "2026-12-29",
  },
  {
    path: "/faq",
    label: "Questions and answers",
    title: `DSA Placement Course FAQ: Fee, Timings, Eligibility | ${site.name}`,
    description: `Answers about the live DSA placement course: fee, class timings, who can join, mock interviews, AI projects, payment, refunds and what happens after you book.`,
    updated: "2026-12-29",
  },
  {
    path: "/contact",
    label: "Contact",
    title: `Contact Us on WhatsApp or Email | ${site.name}`,
    description: `Talk to us before you book the live DSA placement course. Ask about the syllabus, class timings, fee or payment on WhatsApp or by email. We are here to help.`,
    updated: "2026-12-29",
  },
  {
    path: "/privacy",
    label: "Privacy",
    title: `Privacy Policy | ${site.name}`,
    description: `What ${site.name} collects when you create an account or book a seat, why we need it, which services process it, and how you can delete your account.`,
    updated: "2026-12-29",
  },
  {
    path: "/terms",
    label: "Terms",
    title: `Terms of Enrolment | ${site.name}`,
    description: `The terms for booking a seat in ${site.name}: what the fee covers, when your seat is confirmed, the refund rule, and what the course does not promise.`,
    updated: "2026-12-29",
  },
  {
    path: "/refund-policy",
    label: "Refund policy",
    title: `Refund Policy: No Refunds | ${site.name}`,
    description: `${site.name} does not give refunds. Read what this means for the ${FEE} course fee, and what to check about the syllabus and timings before you pay.`,
    updated: "2026-12-29",
  },
] as const satisfies readonly PublicPage[];

export type PagePath = (typeof PAGES)[number]["path"];

export const getPage = (path: PagePath): PublicPage => PAGES.find((p) => p.path === path)!;

/** Title, description, canonical link and share card for one public page. */
export function pageMetadata(path: PagePath): Metadata {
  const { title, description } = getPage(path);
  const images = [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${site.name}: live online DSA placement course` }];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: site.name, type: "website", locale: "en_IN", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
