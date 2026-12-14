import { en } from "./en";
import { vi, type Messages } from "./vi";

export type Locale = "vi" | "en";
export type { Messages };

const catalogs: Record<Locale, Messages> = { vi, en };

/** Messages for a locale; Vietnamese is the default. */
export function messages(locale: Locale = "vi"): Messages {
  return catalogs[locale];
}
