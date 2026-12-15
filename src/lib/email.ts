import type { Mail } from "./alerts";

/**
 * Sends through the Worker's send_email binding (free, to verified addresses only),
 * using its message builder: importing `cloudflare:email` for raw MIME doesn't survive
 * OpenNext's bundle.
 */
export function emailSender(binding: SendEmail) {
	return async (mail: Mail) => {
		await binding.send({ from: mail.from, to: mail.to, subject: mail.subject, text: mail.text });
	};
}
