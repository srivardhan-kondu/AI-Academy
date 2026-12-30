/** Tells Bing and other IndexNow search engines about every page in the live sitemap. Run after a deploy. */
import fs from "node:fs";

const SITE = "https://srivardhan.net";

async function main() {
  const key = fs.readdirSync("public").map((f) => /^([0-9a-f]{32})\.txt$/.exec(f)?.[1]).find(Boolean);
  if (!key) throw new Error("No IndexNow key file in public/");
  const live = await fetch(`${SITE}/${key}.txt`);
  if (!live.ok || (await live.text()).trim() !== key) throw new Error("The key file is not live yet. Deploy first.");
  const sitemap = await fetch(`${SITE}/sitemap.xml`);
  if (!sitemap.ok) throw new Error(`Sitemap answered ${sitemap.status}`);
  const urlList = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key, urlList }),
  });
  if (!res.ok) throw new Error(`IndexNow answered ${res.status}: ${await res.text()}`);
  console.log(`Sent ${urlList.length} URLs (${res.status})`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
