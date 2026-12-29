import { ContactPage } from "@/views/contact";
import { pageMetadata } from "@/views/metadata";

export const metadata = pageMetadata("es", "contact");

export default function Page() {
	return <ContactPage locale="es" />;
}
