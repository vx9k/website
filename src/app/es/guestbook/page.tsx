import { GuestbookPage } from "@/views/guestbook";
import { pageMetadata } from "@/views/metadata";

export const metadata = pageMetadata("es", "guestbook");

export default function Page() {
	return <GuestbookPage locale="es" />;
}
