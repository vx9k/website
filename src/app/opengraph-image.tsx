import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { intro, site } from "./content";

// The preview shown when the site is shared, drawn once at build time as
// the page is: the obsidian canvas, the rail's seam and status mark, and
// the beam. next/og can't take next/font's files, so Inter's 900 comes
// from src/assets/fonts/ (subset to ASCII; SIL Open Font License, OFL.txt
// there); it sets every word.
export const dynamic = "force-static";
export const alt = `${site.name}: ${intro.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const inter = await readFile(join(process.cwd(), "src/assets/fonts/inter-900.ttf"));

// The page's palette (globals.css).
const canvas = "#080808";
const ink = "#ececec";
const ash = "#8a8a8a";
const seam = "#262626";
const signal = "#d92b2b";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", fontFamily: "Inter", background: canvas, color: ink }}>
        <div style={{ width: 240, display: "flex", flexDirection: "column", borderRight: `1px solid ${seam}` }}>
          <div style={{ display: "flex", padding: "28px 32px", fontSize: 56, lineHeight: 0.88, letterSpacing: "-0.045em", borderBottom: `1px solid ${seam}` }}>{intro.name}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "22px 32px", fontSize: 18, color: ink }}>
            <div style={{ width: 14, height: 14, background: signal }} />
            {intro.status.toUpperCase()}
          </div>
          <div style={{ display: "flex", marginTop: "auto", padding: "28px 32px", fontSize: 18, color: ash }}>{site.url.replace("https://", "")}</div>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "0 56px 56px", lineHeight: 0.88, letterSpacing: "-0.045em" }}>
          <div style={{ fontSize: 300 }}>{intro.name}</div>
          <div style={{ fontSize: 104, textTransform: "uppercase" }}>{intro.role}</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Inter", data: inter, weight: 900, style: "normal" }] },
  );
}
