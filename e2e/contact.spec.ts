import { expect, test, waitForTurnstile } from "./helpers";

test("a message is sent, and the form empties", async ({ page }) => {
	await page.goto("/contact");
	await page.getByRole("radio", { name: "A contract" }).check();
	await page.getByLabel("Your name").fill("Playwright");
	await page.getByLabel("Your email").fill("playwright@example.com");
	await page.getByLabel("Message").fill("We need a compositor, tested end to end.");
	await waitForTurnstile(page);
	await page.getByRole("button", { name: "Send" }).click();
	// Locally wrangler writes the email to a file instead of sending it.
	await expect(page.locator("#contact-result")).toHaveText("Thanks. Your message is on its way.");
	await expect(page.getByLabel("Message")).toHaveValue("");
});

test("a problem names its field and keeps what was written", async ({ page }) => {
	await page.goto("/es/contact");
	await page.getByLabel("Tu nombre").fill("Playwright");
	await page.getByLabel("Tu correo").fill("playwright@localhost");
	await page.getByLabel("Mensaje").fill("Un mensaje que no se tiene que perder.");
	await waitForTurnstile(page);
	await page.getByRole("button", { name: "Enviar" }).click();
	await expect(page.locator("#contact-result")).toHaveRole("alert");
	await expect(page.getByLabel("Tu correo")).toHaveAttribute("aria-invalid", "true");
	await expect(page.getByLabel("Tu correo")).toHaveAccessibleDescription(/.+/);
	await expect(page.getByLabel("Mensaje")).toHaveValue("Un mensaje que no se tiene que perder.");
});
