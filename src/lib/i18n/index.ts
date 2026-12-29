import { en, type Messages } from "./en";
import { es } from "./es";
import type { Locale } from "./locales";

export type { Messages } from "./en";
export * from "./locales";

const MESSAGES: Record<Locale, Messages> = { en, es };

export const getMessages = (locale: Locale): Messages => MESSAGES[locale];
