import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { intro, site } from "./content";

// The preview shown when the site is shared, drawn once at build time as
// the page is: the limestone lintel with the red stamp, and the monolith
// in limestone on void. next/og can't take next/font's files, so Big
// Shoulders' 900 (its 72pt Display cut) comes from src/assets/fonts/,
// subset to ASCII (SIL Open Font License, OFL.txt there).
export const dynamic = "force-static";
export const alt = `${site.name}: ${intro.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const bigShoulders = await readFile(join(process.cwd(), "src/assets/fonts/big-shoulders-900.ttf"));

// The page's inks (globals.css).
const ink = { void: "#111110", limestone: "#dcd7cd", stamp: "#b82929" };

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", fontFamily: "Big Shoulders", background: ink.void, color: ink.limestone }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 72, padding: "0 40px", background: ink.limestone, color: ink.void, fontSize: 40 }}>
          <span>{intro.name}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, letterSpacing: "0.12em" }}>
            <span style={{ width: 16, height: 16, background: ink.stamp }} />
            {intro.status.toUpperCase()}
          </span>
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 48, padding: "0 40px 28px" }}>
          <span style={{ fontSize: 520, lineHeight: 0.8 }}>{intro.name}</span>
          <span style={{ display: "flex", flexDirection: "column", fontSize: 92, lineHeight: 0.85, textTransform: "uppercase", paddingBottom: 12 }}>
            {intro.role.split(" ").map((word) => (
              <span key={word}>{word}</span>
            ))}
          </span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Big Shoulders", data: bigShoulders, weight: 900, style: "normal" }] },
  );
}
