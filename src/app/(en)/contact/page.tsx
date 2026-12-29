import { ContactPage } from "@/views/contact";
import { pageMetadata } from "@/views/metadata";

export const metadata = pageMetadata("en", "contact");

export default function Page() {
	return <ContactPage locale="en" />;
}
