import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { dotPaths } from "@/components/dots";
import { FEE, batch, instructor, site } from "@/lib/site";

export const alt = `${site.name}: live online DSA placement course`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when a link to the site is shared. */
export default async function ShareImage() {
  const archivo = await readFile(join(process.cwd(), "assets/archivo-900.ttf"));
  const dots = dotPaths("15");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#ff5a35", color: "#1c0c07", padding: 60, fontFamily: "Archivo" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", width: 600 }}>
            <div style={{ fontSize: 88, lineHeight: 1, letterSpacing: -3 }}>{site.name}</div>
            <div style={{ fontSize: 38, lineHeight: 1.2, marginTop: 28 }}>Live online DSA placement course: 15 algorithms, SQL and 2 AI projects</div>
          </div>
          <svg width={460} height={276} viewBox={dots.viewBox}>
            <path d={dots.small} fill="#1c0c07" />
            <path d={dots.big} fill="#fff" />
          </svg>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", borderTop: "4px solid #1c0c07", paddingTop: 26, fontSize: 30 }}>
          <div>{`${FEE} for 3 months`}</div>
          <div>{`Starts ${batch.startDate}`}</div>
          <div>{`${batch.seats} students`}</div>
        </div>
        <div style={{ fontSize: 28 }}>{`Taught by ${instructor.name}`}</div>
      </div>
    ),
    { ...size, fonts: [{ name: "Archivo", data: archivo, weight: 900 }] },
  );
}
