/** An in-memory stand-in for a KV namespace: just get (text or JSON) and put. */
export function createTestKV(initial: Record<string, string> = {}) {
	const store = new Map(Object.entries(initial));
	return {
		store,
		async get(key: string, type?: "text" | "json") {
			const value = store.get(key);
			if (value === undefined) return null;
			return type === "json" ? JSON.parse(value) : value;
		},
		async put(key: string, value: string) {
			store.set(key, value);
		},
	} as unknown as KVNamespace & { store: Map<string, string> };
}
