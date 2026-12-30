import type { NextConfig } from "next";

const CANONICAL = "https://srivardhan.net";

/** Pages of the earlier academy site that search engines still list, and the closest page today. */
const MOVED = [
  { source: "/academy/:path*", destination: "/syllabus" },
  { source: "/projects/:path*", destination: "/syllabus#month-3" },
  { source: "/labs/:path*", destination: "/syllabus#month-3" },
  { source: "/pricing", destination: "/#fee" },
  { source: "/get-started", destination: "/" },
  { source: "/search", destination: "/" },
];
const WWW = [{ type: "host" as const, value: "www.srivardhan.net" }];

const nextConfig: NextConfig = {
  // Cache Components is intentionally disabled: the header depends on who is logged in.
  serverExternalPackages: ["pg"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      // First, so an old URL on www reaches its new page in one hop.
      ...MOVED.map((r) => ({ source: r.source, has: WWW, destination: CANONICAL + r.destination, permanent: true })),
      { source: "/:path*", has: WWW, destination: `${CANONICAL}/:path*`, permanent: true },
      ...MOVED.map((r) => ({ ...r, permanent: true })),
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
