import { apiResponse, guestbookJson } from "@/lib/api";
import { getGuestbook } from "@/lib/guestbook-data";

export async function GET() {
	return apiResponse(guestbookJson((await getGuestbook())?.notes ?? []));
}
