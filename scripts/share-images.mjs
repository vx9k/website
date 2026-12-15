// Renders the share images (Open Graph, 1200×630) into public/og at build time, so
// serving them costs the Worker nothing: rendering a PNG per request would not fit
// the free plan's CPU time. Run by `pnpm build`; the output is not committed.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ImageResponse } from "next/og.js";
import { createElement as h } from "react";
import { HOME_LINE } from "../src/lib/site.ts";
import { readProjects } from "./content.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "public/og");
const font = (file) => readFileSync(join(ROOT, "src/assets/fonts", file));
const fonts = [
	{ name: "Geist", data: font("Geist-Medium.ttf"), weight: 500, style: "normal" },
	{ name: "Geist", data: font("Geist-Regular.ttf"), weight: 400, style: "normal" },
];

// Direction C: dark ground, the soft glow, a big title and a muted line.
function card(kicker, title, line) {
	return h(
		"div",
		{
			style: {
				width: "100%",
				height: "100%",
				display: "flex",
				flexDirection: "column",
				justifyContent: "flex-end",
				padding: "72px 80px",
				backgroundColor: "#0b0b0c",
				backgroundImage: "radial-gradient(ellipse at 15% 0%, #1f2a26 0%, #0b0b0c 60%)",
				color: "#e9e7e2",
				fontFamily: "Geist",
			},
		},
		h("div", { style: { fontSize: 28, color: "#8b8a86", marginBottom: 24 } }, kicker),
		h(
			"div",
			{ style: { fontSize: 96, fontWeight: 500, letterSpacing: "-0.025em", lineHeight: 1.05 } },
			title,
		),
		h(
			"div",
			{ style: { fontSize: 34, color: "#8b8a86", marginTop: 28, lineHeight: 1.35, maxWidth: 980 } },
			line,
		),
	);
}

async function render(path, element) {
	const response = new ImageResponse(element, { width: 1200, height: 630, fonts });
	const file = join(OUT, path);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, Buffer.from(await response.arrayBuffer()));
}

await render("home.png", card("kthread.dev", "vx", HOME_LINE));
for (const p of readProjects()) {
	await render(`work/${p.slug}.png`, card("kthread.dev / work", p.title, p.description));
}
