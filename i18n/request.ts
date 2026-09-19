import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { locales, type Locale } from "@/i18n/config";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(locales, requested) ? (requested as Locale) : "fr";

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
