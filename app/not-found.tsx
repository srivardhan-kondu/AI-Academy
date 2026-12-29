import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <>
      <SiteHeader links={[{ href: "/", label: "Home" }, { href: "/syllabus", label: "Syllabus" }]} />
      <main id="main" className="wrap pb-24 pt-5">
        <h1 className="display text-[4.25rem] md:text-[6rem]">Page not found</h1>
        <p className="mt-3 text-[1.25rem] font-medium">This page does not exist, or it has moved.</p>
        <Link href="/" className="btn btn-dark mt-7">Go to the home page</Link>
      </main>
    </>
  );
}
