import { ActivityPage } from "@/views/activity";
import { pageMetadata } from "@/views/metadata";

export const metadata = pageMetadata("es", "activity");

export default function Page() {
	return <ActivityPage locale="es" />;
}
