import type { ReactNode } from "react";
import { FEE_INCLUDES } from "@/content/programme";
import { SeatDots } from "@/components/dots";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { FEE, batch, site } from "@/lib/site";

/** The fee card beside a form: used for booking, login and sign-up. */
export function SeatLayout({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader book={false} />
      <main id="main" className="wrap grid gap-x-16 gap-y-12 pb-24 pt-5 lg:grid-cols-[28.3125rem_minmax(0,1fr)] lg:items-start">
        <div className="lg:order-2">
          <h1 className="display text-[4rem] leading-[0.92] md:text-[5.9rem]">{title}</h1>
          {intro && <p className="mt-3 text-[1.25rem] font-medium">{intro}</p>}
          <div className="mt-8">{children}</div>
        </div>
        <aside aria-label="What the fee covers" className="bg-orange p-6 md:p-[2.375rem] lg:order-1">
          <p className="display text-[2.625rem]">{site.name}</p>
          <p className="mt-2 font-semibold">3-month programme</p>
          <p className="display mt-6 text-[clamp(6rem,30vw,7.75rem)]">{FEE}</p>
          <p className="mt-2 text-[1.25rem] font-bold">for all 3 months</p>
          <ul className="my-5 space-y-2 border-y-2 border-ink py-5 font-semibold">
            {FEE_INCLUDES.map((i) => <li key={i}>{i}</li>)}
          </ul>
          <SeatDots count={batch.seats} perRow={batch.seats / 2} className="gap-x-[7px] gap-y-1 sm:gap-x-2 text-white [&>span]:size-3 sm:[&>span]:size-[13px]" />
          <p className="mt-3 font-bold">Only {batch.seats} students in the whole batch</p>
        </aside>
      </main>
      <SiteFooter book={false} />
    </>
  );
}
