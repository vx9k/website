import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { intro, showcase, site } from "./content";

// The preview shown when the site is shared, drawn once at build time as
// the page is: the marble block under a dark sky, its open frame on the
// left and VX cut into the blank wall on the right, standing on its steps.
// next/og can't take next/font's files, so Jost Medium comes from
// src/assets/fonts/, subset to ASCII (SIL Open Font License, OFL.txt there).
export const dynamic = "force-static";
export const alt = `${site.name}: ${showcase.join(", ")}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const jost = await readFile(join(process.cwd(), "src/assets/fonts/jost-500.ttf"));

// The page's inks (globals.css).
const ink = { void: "#111110", limestone: "#dcd7cd", stamp: "#b82929" };
const member = 12;

function Bay({ height, rail }: { height: number; rail: boolean }) {
  return (
    <div style={{ display: "flex", flex: 1, height, background: ink.void, position: "relative" }}>
      {rail && <div style={{ position: "absolute", left: 0, right: 6, top: Math.round(height * 0.58), height: 3, background: ink.limestone }} />}
    </div>
  );
}

export default function Image() {
  const row = (height: number, key: number, rail = true) => (
    <div key={key} style={{ display: "flex", gap: member }}>
      {[0, 1, 2, 3].map((i) => (
        <Bay key={i} height={height} rail={rail} />
      ))}
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", fontFamily: "Jost", background: ink.void }}>
        <div style={{ display: "flex", width: 1000, background: ink.limestone, color: ink.void }}>
          <div style={{ display: "flex", flexDirection: "column", gap: member, padding: member, width: 630 }}>
            {[0, 1, 2].map((i) => row(62, i))}
            {row(104, 3, false)}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18, padding: 34, flex: 1 }}>
            <span style={{ fontSize: 76, letterSpacing: "0.35em", lineHeight: 1 }}>{intro.name}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 20, letterSpacing: "0.16em" }}>
              <span style={{ width: 12, height: 12, background: ink.stamp }} />
              {intro.status.toUpperCase()}
            </span>
          </div>
        </div>
        {[1040, 1100, 1160, 1200].map((w) => (
          <div key={w} style={{ display: "flex", width: w, height: 10, marginTop: 5, background: ink.limestone }} />
        ))}
        <div style={{ display: "flex", height: 40 }} />
      </div>
    ),
    { ...size, fonts: [{ name: "Jost", data: jost, weight: 500, style: "normal" }] },
  );
}
