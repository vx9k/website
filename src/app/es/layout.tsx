import type { ReactNode } from "react";
import { Document } from "@/components/root-layout";
import { rootMetadata } from "@/views/metadata";

export { viewport } from "@/components/root-layout";
export const metadata = rootMetadata("es");

export default function Layout({ children }: { children: ReactNode }) {
	return <Document locale="es">{children}</Document>;
}
