import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap pb-24 pt-5">
        <h1 className="display text-[4.25rem] md:text-[6rem]">Page not found</h1>
        <p className="mt-3 text-[1.25rem] font-medium">This page does not exist, or it has moved.</p>
        <p className="mt-2">Looking for the old AI academy lessons? They are no longer here. This site is now home to a live DSA placement course.</p>
        <div className="mt-7 flex flex-wrap gap-3.5">
          <Link href="/" className="btn btn-dark">Go to the home page</Link>
          <Link href="/syllabus" className="btn btn-line">See the 12-week syllabus</Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
