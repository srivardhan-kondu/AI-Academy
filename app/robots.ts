import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

// A crawler with its own group ignores the "*" group, so the AI crawlers are named in the
// same group: they are welcome, but not in the private areas.
const CRAWLERS = ["*", "OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "GPTBot", "ClaudeBot", "Google-Extended"];

// /book, /login and /signup are not blocked: they carry a noindex tag, which a crawler
// can only obey if it is allowed to read the page.
const PRIVATE = ["/admin", "/dashboard", "/account", "/api/", "/auth/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: CRAWLERS, allow: "/", disallow: PRIVATE },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
