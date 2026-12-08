// Verifies kthread.dev in a real browser. Usage, from a folder where
// Playwright is installed (see SKILL.md):
//
//   node check.mjs http://localhost:8787 /path/to/shot-prefix
//
// Screenshots each size the brief names, then exercises the dialogs, the
// work slab's hover, the Motion switch and the 404, and prints every
// console error. Exits 1 if anything fails.
import { chromium } from "playwright";

const [base = "http://localhost:8787", out = "shot"] = process.argv.slice(2);
const sizes = [[1440, 900], [1366, 768], [1920, 1080], [768, 1024], [390, 844], [375, 667]];
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failures.push(what);
};

const browser = await chromium.launch();

// One screen at every size, nothing wider than the viewport.
for (const [w, h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const [sh, ih, sw, iw] = await page.evaluate(() => [document.documentElement.scrollHeight, innerHeight, document.documentElement.scrollWidth, innerWidth]);
  check(sh <= ih && sw <= iw, `${w}x${h} fits one screen (${sw}x${sh})`);
  await page.screenshot({ path: `${out}-${w}x${h}.png` });
  await page.close();
}

const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(base + "/", { waitUntil: "networkidle" });

// Each dialog: opens, takes focus on Close, closes on Esc, gives focus back.
for (const name of ["Repositories", "Skills", "Contact"]) {
  const button = page.getByRole("button", { name, exact: true });
  await button.click();
  await page.waitForTimeout(200);
  const focus = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? "");
  check(focus.startsWith("Close"), `${name}: focus moves to Close`);
  if (name === "Repositories") await page.screenshot({ path: `${out}-dialog.png` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  const open = await page.evaluate(() => !!document.querySelector("dialog[open]"));
  const back = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? "");
  check(!open && back === name, `${name}: Esc closes and focus returns`);
}

// The work slab inverts on hover.
await page.hover(".work-link");
await page.waitForTimeout(120);
const bg = await page.evaluate(() => getComputedStyle(document.querySelector(".work-link")).backgroundColor);
check(bg === "rgb(236, 236, 236)", `work slab inverts on hover (${bg})`);
await page.screenshot({ path: `${out}-hover.png` });

// The Motion switch stops everything and remembers it.
const before = await page.evaluate(() => document.getAnimations().length);
await page.click("label.switch-row");
await page.waitForTimeout(100);
const after = await page.evaluate(() => document.getAnimations().length);
check(before > 0 && after === 0, `motion switch stops every animation (${before} -> ${after})`);
await page.reload({ waitUntil: "networkidle" });
check(!(await page.evaluate(() => document.getElementById("motion").checked)), "motion stays off after a reload");

// Missing paths get the 404 page with a 404 status.
const res = await page.goto(base + "/no-such-page", { waitUntil: "networkidle" });
check(res.status() === 404, `a missing path is a 404 (${res.status()})`);

// Reduced motion: the switch starts off.
const reduced = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
await reduced.goto(base + "/", { waitUntil: "networkidle" });
check(!(await reduced.evaluate(() => document.getElementById("motion").checked)), "switch starts off under reduced motion");

// The 404's own "Failed to load resource" is expected; anything else isn't.
const real = errors.filter((e) => !/status of 404/.test(e));
check(real.length === 0, `no console errors${real.length ? ": " + real.join(" | ") : ""}`);

await browser.close();
process.exit(failures.length ? 1 : 0);
