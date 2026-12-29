// Renders the share images (Open Graph, 1200×630) into public/og at build time, so
// serving them costs the Worker nothing: rendering a picture per request would not fit
// the free plan's CPU time. Run by `pnpm build`; the output is not committed.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ImageResponse } from "next/og.js";
import { createElement as h } from "react";
import sharp from "sharp";
import { en } from "../src/lib/i18n/en.ts";
import { es } from "../src/lib/i18n/es.ts";
import { readProjects } from "./content.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "public/og");
const asset = (path) => readFileSync(join(ROOT, "src/assets", path));
const font = (weight, name) => ({
	name: "Inter",
	data: asset(`fonts/Inter-${name}-latin.woff`),
	weight,
	style: "normal",
});
const fonts = [font(400, "Regular"), font(700, "Bold")];

// The page's picture, darkened from below so the words can be read on any of them.
function card(art, title, line) {
	const picture = `data:image/jpeg;base64,${asset(`share/${art}.jpg`).toString("base64")}`;
	const fill = { position: "absolute", top: 0, left: 0, width: 1200, height: 630 };
	return h(
		"div",
		{
			style: {
				width: "100%",
				height: "100%",
				display: "flex",
				flexDirection: "column",
				justifyContent: "flex-end",
				padding: "64px 72px",
				color: "#f4f7fa",
				fontFamily: "Inter",
			},
		},
		h("img", { src: picture, width: 1200, height: 630, style: fill }),
		h("div", {
			style: {
				...fill,
				backgroundImage:
					"linear-gradient(0deg, rgba(15,19,23,0.94) 0%, rgba(15,19,23,0.72) 42%, rgba(15,19,23,0) 82%)",
			},
		}),
		h("div", { style: { fontSize: 26, color: "#c9d3dc", marginBottom: 14 } }, "kthread.dev"),
		h(
			"div",
			{ style: { fontSize: 92, fontWeight: 700, letterSpacing: "-0.035em", lineHeight: 1.02 } },
			title,
		),
		h(
			"div",
			{
				style: { fontSize: 32, color: "#dfe6ec", marginTop: 22, lineHeight: 1.35, maxWidth: 1000 },
			},
			line,
		),
	);
}

async function render(path, element) {
	const response = new ImageResponse(element, { width: 1200, height: 630, fonts });
	const file = join(OUT, path);
	mkdirSync(dirname(file), { recursive: true });
	// The pictures are photographs as far as PNG is concerned; as JPEG they are a tenth.
	const jpeg = sharp(Buffer.from(await response.arrayBuffer())).jpeg({
		quality: 86,
		mozjpeg: true,
	});
	writeFileSync(file, await jpeg.toBuffer());
}

const projects = readProjects();
await Promise.all(
	Object.entries({ en, es }).flatMap(([locale, t]) => [
		render(`${locale}/home.jpg`, card("kthread", t.home.line, t.home.who)),
		...["activity", "guestbook", "contact", "search"].map((page) =>
			render(`${locale}/${page}.jpg`, card("kthread", t[page].title, t[page].description)),
		),
		...projects.map((p) =>
			render(`${locale}/work/${p.slug}.jpg`, card(p.slug, p.title, p.text[locale].description)),
		),
	]),
);
