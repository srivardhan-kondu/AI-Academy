"use client";

import { useState } from "react";
import type { Algorithm } from "@/content/programme";
import { cn } from "@/lib/utils";

export function AlgorithmPicker({ algorithms }: { algorithms: Algorithm[] }) {
  const [picked, setPicked] = useState(1);
  const current = algorithms.find((a) => a.n === picked)!;
  return (
    <div className="grid gap-x-16 lg:grid-cols-[minmax(0,1fr)_22.5rem]">
      <ul className="grid content-start gap-y-1 sm:max-lg:gap-x-4 lg:grid-cols-2 lg:gap-x-4">
        {algorithms.map((a) => {
          const on = a.n === picked;
          return (
            <li key={a.n}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(a.n)}
                className={cn("flex min-h-[3.25rem] w-full cursor-pointer items-center gap-3.5 px-1.5 text-left font-bold", on ? "bg-ink-2" : "hover:bg-ink-2/60")}
              >
                <span className={cn("num size-[2.375rem] text-base text-ink", on ? "bg-orange" : "bg-white")}>{a.n}</span>
                {a.title}
              </button>
              {on && (
                <div className="bg-orange py-4 pl-[3.625rem] pr-5 text-ink lg:hidden">
                  <p className="font-medium">{a.text}</p>
                  <p className="mt-1.5 font-bold">{a.when}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div aria-live="polite" className="hidden min-h-[27.75rem] flex-col justify-between bg-orange p-8 text-ink lg:flex">
        <p aria-hidden className="display text-[9rem] leading-[0.9] text-white">{current.n}</p>
        <div>
          <h3 className="display text-[2.75rem]">{current.title}</h3>
          <p className="mt-2.5 text-[1.25rem] font-medium">{current.text}</p>
          <p className="mt-2.5 font-bold">{current.when}: {current.topic}</p>
        </div>
      </div>
    </div>
  );
}
