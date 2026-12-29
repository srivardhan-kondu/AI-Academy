import Link from "next/link";
import { ALGORITHMS, COMPANIES, INCLUDED, MONTHS, QUESTIONS, STEPS } from "@/content/programme";
import { AlgorithmPicker } from "@/components/algorithm-picker";
import { Dots, SeatDots } from "@/components/dots";
import { Fact } from "@/components/fact";
import { SiteHeader } from "@/components/site-header";
import { WhatsAppLink } from "@/components/whatsapp-link";
import { FEE, batch, site } from "@/lib/site";

const NAV = [
  { href: "/syllabus", label: "Syllabus" },
  { href: "/#fee", label: "Fee" },
  { href: "/#questions", label: "Questions" },
];

export default function HomePage() {
  const details = [
    { label: "Starts", value: batch.startDate, placeholder: "START DATE" },
    { label: "Class time", value: batch.classTime, placeholder: "DAYS AND TIME" },
    { label: "Where", value: batch.where, placeholder: "ONLINE OR ADDRESS" },
  ];
  return (
    <>
      <div className="bg-orange">
        <SiteHeader links={NAV} />
        <section className="wrap pb-12 pt-5 md:pb-[4.5rem]">
          <h1 className="display text-[clamp(4.5rem,11.05vw,8.84rem)]">{site.name}</h1>
          <div className="mt-10 grid gap-x-14 gap-y-10 md:mt-8 lg:grid-cols-2">
            <div className="lg:order-2 lg:pl-1">
              <h2 className="h2 text-balance">{site.tagline}</h2>
              <p className="mt-5 text-[1.25rem] font-medium">{site.description}</p>
              <div className="mt-6 flex gap-3.5 max-sm:flex-col max-sm:items-start">
                <Link href="/book" className="btn btn-dark">Book your seat</Link>
                <Link href="/syllabus" className="btn btn-line">See the syllabus</Link>
              </div>
              <p className="mt-5 font-semibold">{FEE} for all 3 months. Only {batch.seats} students in the batch.</p>
            </div>
            <div className="lg:order-1">
              <Dots value="15" className="w-full" />
              <p className="mt-4 text-[1.0625rem] font-semibold">That number is made of 1,500 dots. You noticed only the 15.</p>
            </div>
          </div>
        </section>
      </div>

      <main id="main">
        <section className="wrap pt-[4.75rem]">
          <h2 className="h2">How you learn each algorithm</h2>
          <ol className="mt-8 grid gap-x-12 gap-y-7 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.title} className="border-t-[3px] border-ink pt-5">
                <h3 className="display text-[2.125rem]">{s.title}</h3>
                <p className="mt-2">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="wrap grid gap-x-12 gap-y-9 py-20 md:grid-cols-3">
          <h2 className="h2">What you get in 3{"\u00a0"}months</h2>
          <ul className="grid gap-x-12 gap-y-7 md:col-span-2 md:grid-flow-col md:grid-cols-2 md:grid-rows-3">
            {INCLUDED.map((i) => (
              <li key={i.title}>
                <h3 className="text-[1.375rem] font-bold leading-[1.4]">{i.title}</h3>
                <p className="mt-0.5">{i.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-ink text-white">
          <div className="wrap py-20">
            <h2 className="h2">These are the 15</h2>
            <p className="mb-9 mt-2 text-[1.25rem] font-medium">Pick one to see what it does and when you learn it.</p>
            <AlgorithmPicker algorithms={ALGORITHMS} />
          </div>
        </section>

        <section className="wrap py-20">
          <h2 className="h2">What you can do after each month</h2>
          <ul className="mt-9 grid gap-x-8 gap-y-11 md:grid-cols-3">
            {MONTHS.map((m) => (
              <li key={m.n}>
                <div className="bg-orange p-6">
                  <Dots value={`${m.n}`} className="max-md:h-40" />
                </div>
                <h3 className="display mt-6 text-[2rem]">{m.title}</h3>
                <p className="mt-3"><strong>{m.by}</strong> {m.outcome}</p>
              </li>
            ))}
          </ul>
          <Link href="/syllabus" className="btn btn-line mt-10">See all 12 weeks</Link>
        </section>

        <section className="wrap pb-20">
          <h2 className="h2">Companies you can prepare for</h2>
          <div className="mt-8 grid gap-x-12 gap-y-12 md:grid-cols-2">
            {COMPANIES.map((group) => (
              <div key={group.title} className="border-t-[3px] border-ink pt-5">
                <h3 className="text-[1.375rem] font-bold">{group.title}</h3>
                <p className="mt-0.5">{group.text}</p>
                <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4">
                  {group.names.map((name) => (
                    <li key={name} className="display text-[1.75rem] md:text-[2.125rem]">{name}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-9 max-w-[43rem]">Hiring rounds change by company and year. We are not partnered with these companies, and no course can promise you a job.</p>
        </section>

        <section id="fee" className="bg-orange">
          <div className="wrap grid gap-x-14 gap-y-12 py-[4.75rem] lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-[1.375rem] font-bold">One fee for everything</h2>
              <p className="display mt-3 text-[clamp(7rem,17.2vw,13.75rem)] leading-[0.85]">{FEE}</p>
              <p className="mt-5 text-[1.5rem] font-bold">for all 3 months</p>
              <p className="mt-2">About ₹{Math.round(batch.feeRupees / 90)} a day</p>
              <Link href="/book" className="btn btn-dark mt-7">Book your seat</Link>
            </div>
            <div className="bg-white p-6 md:p-9 lg:-mt-10 lg:ml-1">
              <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
                <p className="display text-[8.5rem] leading-[0.75] text-rust">{batch.seats}</p>
                <div className="max-sm:w-full">
                  <SeatDots count={batch.seats} perRow={10} className="gap-[3px] text-orange [&>span]:size-[17px]" />
                  <p className="mt-2 text-[1.25rem] font-bold">students in the whole batch</p>
                </div>
              </div>
              <dl className="mt-7 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border-t-2 border-ink pt-5">
                {details.map((d) => (
                  <div key={d.label} className="contents">
                    <dt className="font-bold">{d.label}</dt>
                    <dd><Fact value={d.value} placeholder={d.placeholder} /></dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section id="questions" className="wrap grid gap-x-12 gap-y-8 py-20 lg:grid-cols-2">
          <h2 className="h2">Questions students ask</h2>
          <div className="border-b-2 border-ink">
            {QUESTIONS.map((item, i) => (
              <Question key={item.q} q={item.q} open={i === 0}>{item.a}</Question>
            ))}
            <Question q="Can I get a refund?"><Fact value={batch.refundRule} placeholder="YOUR REFUND RULE" /></Question>
          </div>
        </section>
      </main>

      <footer className="bg-ink text-white">
        <div className="wrap grid gap-8 py-12 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <div>
            <p className="display text-[2.5rem]">{site.name}</p>
            <p className="mt-2 font-bold">{site.org}</p>
          </div>
          <div>
            <p className="font-bold">Talk to us before you book</p>
            <p className="mt-1.5"><WhatsAppLink /></p>
            <p className="mt-1.5"><a className="link" href={`mailto:${batch.email}`}>{batch.email}</a></p>
          </div>
          <Link href="/book" className="btn btn-orange justify-self-start">Book your seat</Link>
        </div>
      </footer>
    </>
  );
}

function Question({ q, open, children }: { q: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-t-2 border-ink">
      <summary className="flex min-h-[3.75rem] cursor-pointer list-none items-center justify-between gap-4 py-2 text-[1.25rem] font-bold leading-[1.3] [&::-webkit-details-marker]:hidden">
        {q}
        <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 stroke-current stroke-[2.5] group-open:rotate-45"><path d="M8 0v16M0 8h16" /></svg>
      </summary>
      <p className="pb-6">{children}</p>
    </details>
  );
}
