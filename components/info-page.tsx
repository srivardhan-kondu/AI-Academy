import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import type { PagePath } from "@/lib/pages";
import { breadcrumbSchema } from "@/lib/schema-org";

/** A page that is mostly text: about, contact, questions and policies. */
export function InfoPage({ path, title, intro, schema = [], children }: { path: PagePath; title: string; intro: string; schema?: object[]; children: ReactNode }) {
  return (
    <>
      <JsonLd graph={[breadcrumbSchema(path), ...schema]} />
      <SiteHeader />
      <main id="main" className="wrap pb-20 pt-9">
        <h1 className="display text-balance text-[3.5rem] md:text-[6rem]">{title}</h1>
        <p className="mt-5 max-w-[43rem] text-[1.25rem] font-medium">{intro}</p>
        <div className="mt-12 space-y-10">{children}</div>
      </main>
      <SiteFooter />
    </>
  );
}

export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-4 border-t-2 border-ink pt-6 md:grid-cols-3">
      <h2 className="display text-[2rem]">{title}</h2>
      <div className="max-w-[43rem] space-y-4 md:col-span-2">{children}</div>
    </section>
  );
}
