import { HomePage } from "@/views/home";
import { homeMetadata } from "@/views/metadata";

export const metadata = homeMetadata("es");

export default function Page() {
	return <HomePage locale="es" />;
}
