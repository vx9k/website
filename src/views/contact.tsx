import { ContactForm } from "@/components/forms/contact-form";
import { Shell } from "@/components/shell";
import { getMessages, type Locale } from "@/lib/i18n";

export function ContactPage({ locale }: { locale: Locale }) {
	const t = getMessages(locale).contact;
	return (
		<Shell locale={locale} path="/contact" current="contact" title={t.title} lead={t.lead}>
			<div className="mt-12 max-w-[720px]">
				<ContactForm locale={locale} />
			</div>
		</Shell>
	);
}
