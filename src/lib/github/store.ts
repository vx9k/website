import type { GithubData } from "./types";

// v2 added the calendar, releases, languages and repos outside vx's account. After the deploy
// that brings a new version, the first visit fetches it (see worker.ts).
const KEY = "github:v2";

export async function readGithubData(kv: KVNamespace): Promise<GithubData | null> {
	return kv.get<GithubData>(KEY, "json");
}

export async function writeGithubData(kv: KVNamespace, data: GithubData): Promise<void> {
	await kv.put(KEY, JSON.stringify(data));
}
