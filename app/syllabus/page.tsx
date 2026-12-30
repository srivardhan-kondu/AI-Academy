import Link from "next/link";
import { ALGORITHMS, MONTHS } from "@/content/programme";
import { Dots } from "@/components/dots";
import { JsonLd } from "@/components/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { pageMetadata } from "@/lib/pages";
import { breadcrumbSchema } from "@/lib/schema-org";
import { FEE, batch } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata = pageMetadata("/syllabus");

export default function SyllabusPage() {
  return (
    <>
      <JsonLd graph={[breadcrumbSchema("/syllabus")]} />
      <SiteHeader />
      <main id="main">
        <div className="wrap pb-14 pt-9">
          <h1 className="display text-[4.5rem] md:text-[6.75rem]">12-week syllabus</h1>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <p className="max-w-[25rem] text-[1.25rem] font-medium">What you study every week, from your first algorithm to a full mock placement drive.</p>
            <nav aria-label="Months" className="flex flex-wrap gap-2 sm:gap-2.5">
              {MONTHS.map((m) => (
                <a key={m.n} href={`#month-${m.n}`} className="btn btn-line btn-sm">Month {m.n}</a>
              ))}
            </nav>
          </div>
        </div>

        {MONTHS.map((m) => (
          <section key={m.n} id={`month-${m.n}`} aria-labelledby={`month-${m.n}-title`}>
            <div className="bg-orange">
              <div className="wrap grid gap-8 pb-11 pt-12 md:grid-cols-[minmax(0,1fr)_18.75rem]">
                <div>
                  <h2 id={`month-${m.n}-title`} className="display text-[5.5rem] leading-[0.92] md:text-[7.75rem]">Month {m.n}</h2>
                  <p className="display mt-4 text-[2.25rem] md:text-[2.875rem]">{m.title}</p>
                  <p className="mt-3 max-w-[43rem] text-[1.25rem] font-semibold">{m.by} {m.outcome}</p>
                </div>
                <Dots value={`${m.n}`} className="w-48 md:w-full" />
                <div className="md:col-span-2">
                  <p className="font-bold">{m.progress}</p>
                  <ol aria-hidden className="mt-3 flex flex-wrap gap-2 sm:gap-2.5">
                    {ALGORITHMS.map(({ n }) => (
                      <li key={n} className={cn("num size-11 border-2 text-[1.125rem]", n < m.from ? "border-ink bg-ink text-white" : n <= m.to ? "border-white bg-white" : "border-ink")}>{n}</li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
            <div className="wrap pb-16 pt-7">
              {m.weeks.map((w) => (
                <article key={w.n} className="grid gap-x-8 gap-y-7 border-t-2 border-ink pb-8 pt-6 lg:grid-cols-[14.375rem_minmax(0,1fr)_19.625rem]">
                  <div>
                    <h3 className="display text-[2.5rem]">Week {w.n}</h3>
                    <p className="mt-2 max-w-[13rem] font-bold leading-[1.35]">{w.topic}</p>
                  </div>
                  <ul className="space-y-5">
                    {w.items.map((i) => (
                      <li key={i.title} className="grid grid-cols-[2.625rem_minmax(0,1fr)] gap-x-4">
                        <span className={cn("num size-[2.625rem] text-[1.125rem] text-white", i.n ? "bg-ink" : "bg-orange")}>{i.n}</span>
                        <div>
                          <h4 className="display pt-0.5 text-[1.75rem]">{i.title}</h4>
                          <p className="mt-1.5">{i.text}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <dl className="space-y-3.5">
                    {w.side.map((s) => (
                      <div key={s.title}>
                        <dt className="font-bold">{s.title}</dt>
                        <dd>{s.text}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
            </div>
          </section>
        ))}
        <section aria-label="Fee" className="bg-orange">
          <div className="wrap flex flex-wrap items-center justify-between gap-6 py-12">
            <div>
              <p className="display text-[2.75rem]">{FEE} for all 3 months</p>
              <p className="mt-2 font-bold">Only {batch.seats} students in the batch</p>
            </div>
            <Link href="/book" className="btn btn-dark">Book your seat</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
