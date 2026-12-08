// Verifies kthread.dev in a real browser. Usage, from a folder where
// Playwright is installed (see SKILL.md):
//
//   node check.mjs http://localhost:8787 /path/to/shot-prefix
//
// Screenshots each size the brief names (the first screen and the whole
// page), then exercises the dialogs, the doors' floodlight, reduced motion
// and the 404, and prints every console error. Exits 1 if anything fails.
import { chromium } from "playwright";

const [base = "http://localhost:8787", out = "shot"] = process.argv.slice(2);
const sizes = [[1440, 900], [1366, 768], [1920, 1080], [768, 1024], [390, 844], [375, 667]];
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failures.push(what);
};

const browser = await chromium.launch();

// The page scrolls down, never sideways.
for (const [w, h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  check(sw <= w, `${w}x${h} has no sideways scroll (${sw})`);
  await page.screenshot({ path: `${out}-${w}x${h}.png` });
  await page.screenshot({ path: `${out}-${w}x${h}-full.png`, fullPage: true });
  await page.close();
}

const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(base + "/", { waitUntil: "networkidle" });

// Each dialog's door: opens it, focus moves to Close, Esc closes it, focus
// returns to the door.
for (const id of ["repos", "skills", "contact"]) {
  const door = page.locator(`button[command="show-modal"][commandfor="${id}"]`);
  await door.click();
  await page.waitForTimeout(150);
  const focus = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? "");
  check(focus.startsWith("Close"), `${id}: focus moves to Close`);
  if (id === "repos") await page.screenshot({ path: `${out}-dialog.png` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  const open = await page.evaluate(() => !!document.querySelector("dialog[open]"));
  const back = await page.evaluate((id) => document.activeElement?.getAttribute("commandfor") === id, id);
  check(!open && back, `${id}: Esc closes and focus returns to its door`);
}

// The floodlight: a door inverts to limestone on hover.
await page.locator(".door").first().hover();
await page.waitForTimeout(100);
const bg = await page.evaluate(() => getComputedStyle(document.querySelector(".door")).backgroundColor);
check(bg === "rgb(220, 215, 205)", `a door floods limestone on hover (${bg})`);
await page.screenshot({ path: `${out}-hover.png`, fullPage: true });

// Missing paths get the 404 page with a 404 status.
const res = await page.goto(base + "/no-such-page", { waitUntil: "networkidle" });
check(res.status() === 404, `a missing path is a 404 (${res.status()})`);

// Reduced motion: no transitions anywhere.
const reduced = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
await reduced.goto(base + "/", { waitUntil: "networkidle" });
const moving = await reduced.evaluate(() =>
  [...document.querySelectorAll("*")].filter((el) => parseFloat(getComputedStyle(el).transitionDuration) > 0).length,
);
check(moving === 0, `reduced motion leaves no transitions (${moving})`);

// The 404's own "Failed to load resource" is expected; anything else isn't.
const real = errors.filter((e) => !/status of 404/.test(e));
check(real.length === 0, `no console errors${real.length ? ": " + real.join(" | ") : ""}`);

await browser.close();
process.exit(failures.length ? 1 : 0);
