import type { MetadataRoute } from "next";
import { PAGES } from "@/lib/pages";
import { siteUrl } from "@/lib/utils";

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({ url: new URL(p.path, siteUrl()).toString(), lastModified: p.updated }));
}
