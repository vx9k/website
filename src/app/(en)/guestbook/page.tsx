import { GuestbookPage } from "@/views/guestbook";
import { pageMetadata } from "@/views/metadata";

export const metadata = pageMetadata("en", "guestbook");

export default function Page() {
	return <GuestbookPage locale="en" />;
}
