import { pageMetadata } from "@/views/metadata";
import { SearchPage } from "@/views/search";

export const metadata = pageMetadata("en", "search");

export default function Page() {
	return <SearchPage locale="en" />;
}
