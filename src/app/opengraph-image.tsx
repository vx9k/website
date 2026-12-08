import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { intro, showcase, site } from "./content";

// The preview shown when the site is shared, drawn once at build time as
// the page is: the limestone lintel with the red stamp, and the monolith
// in limestone on void: VX in Jacquard 24, the first skills in Pirata One. next/og
// can't take next/font's files, so both come from src/assets/fonts/ (SIL
// Open Font License, OFL.txt there).
export const dynamic = "force-static";
export const alt = `${site.name}: ${showcase.slice(0, 4).join(", ")}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fonts = join(process.cwd(), "src/assets/fonts");
const jacquard = await readFile(join(fonts, "jacquard-24.ttf"));
const pirata = await readFile(join(fonts, "pirata-one.ttf"));

// The page's inks (globals.css).
const ink = { void: "#111110", limestone: "#dcd7cd", stamp: "#b82929" };

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", fontFamily: "Pirata One", background: ink.void, color: ink.limestone }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 72, padding: "0 40px", background: ink.limestone, color: ink.void, fontSize: 48 }}>
          <span style={{ fontFamily: "Jacquard 24" }}>{intro.name}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 36 }}>
            <span style={{ width: 16, height: 16, background: ink.stamp }} />
            {intro.status}
          </span>
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 48, padding: "0 40px 28px" }}>
          <span style={{ fontFamily: "Jacquard 24", fontSize: 480, lineHeight: 0.8 }}>{intro.name}</span>
          <span style={{ display: "flex", flexDirection: "column", fontSize: 80, lineHeight: 0.95, paddingBottom: 12 }}>
            {showcase.slice(0, 4).map((s) => (
              <span key={s}>{s}</span>
            ))}
          </span>
        </div>
      </div>
    ),
    { ...size, fonts: [
      { name: "Jacquard 24", data: jacquard, weight: 400, style: "normal" },
      { name: "Pirata One", data: pirata, weight: 400, style: "normal" },
    ] },
  );
}
