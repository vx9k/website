// Crawlers, link previews, headless browsers and HTTP libraries. Views from these
// aren't counted; neither are requests with no user agent at all.
const BOT =
	/bot\b|bot\/|crawl|spider|slurp|archiver|headless|lighthouse|preview|facebookexternalhit|curl|wget|python|go-http|java\/|okhttp|axios|node-fetch|undici|playwright|puppeteer|phantomjs/i;

export function isBot(userAgent: string | null): boolean {
	if (!userAgent) return true;
	return BOT.test(userAgent);
}
