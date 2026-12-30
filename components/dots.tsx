import { DOTS } from "@/content/dots";

/** The SVG paths of a halftone numeral, one circle per dot. */
export function dotPaths(value: keyof typeof DOTS) {
  const rows = DOTS[value];
  let small = "";
  let big = "";
  // One path per colour keeps the page light: 1,500 separate elements would not be.
  const circle = (x: number, y: number, r: number) => `M${+(x - r).toFixed(2)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === ".") small += circle(x, y, 0.08);
      else big += circle(x, y, +(Number(c) / 18).toFixed(2));
    }),
  );
  return { small, big, viewBox: `-0.5 -0.5 ${rows[0].length} ${rows.length}` };
}

export function Dots({ value, className }: { value: keyof typeof DOTS; className?: string }) {
  const { small, big, viewBox } = dotPaths(value);
  return (
    <svg viewBox={viewBox} className={className} aria-hidden>
      <path d={small} className="fill-ink" />
      <path d={big} className="fill-white" />
    </svg>
  );
}

/** One dot per seat in the batch. */
export function SeatDots({ count, perRow, className }: { count: number; perRow: number; className: string }) {
  return (
    <div aria-hidden className={`grid w-fit ${className}`} style={{ gridTemplateColumns: `repeat(${perRow}, auto)` }}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="rounded-full bg-current" />
      ))}
    </div>
  );
}
