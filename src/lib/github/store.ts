import type { GithubData } from "./types";

const KEY = "github:v1";

export async function readGithubData(kv: KVNamespace): Promise<GithubData | null> {
	return kv.get<GithubData>(KEY, "json");
}

export async function writeGithubData(kv: KVNamespace, data: GithubData): Promise<void> {
	await kv.put(KEY, JSON.stringify(data));
}
