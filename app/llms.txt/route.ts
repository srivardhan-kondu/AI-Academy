import { PAGES } from "@/lib/pages";
import { instructor, site } from "@/lib/site";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-static";

/** A plain-text summary for AI tools. */
export function GET() {
  const link = (label: string, path: string) => `- [${label}](${new URL(path, siteUrl())})`;
  const body = [
    `# ${site.org} — ${site.name}`,
    `> ${site.summary}`,
    `> Instructor: ${instructor.name}.`,
    "",
    "## Key pages",
    ...PAGES.map((p) => link(p.label, p.path)),
    link("Book a seat", "/book"),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
