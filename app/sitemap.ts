import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/syllabus", "/book"].map((path) => ({ url: `${siteUrl()}${path}` }));
}
