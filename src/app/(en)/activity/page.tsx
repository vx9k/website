import { ActivityPage } from "@/views/activity";
import { pageMetadata } from "@/views/metadata";

export const metadata = pageMetadata("en", "activity");

export default function Page() {
	return <ActivityPage locale="en" />;
}
