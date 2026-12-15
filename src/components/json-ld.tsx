/**
 * Structured data for search engines and agents. `<` is escaped so no value can close
 * the script element; the Worker adds the nonce like any other script.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
	return (
		<script
			type="application/ld+json"
			// biome-ignore lint/security/noDangerouslySetInnerHtml: JSON with < escaped, built from repo data.
			dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
		/>
	);
}
