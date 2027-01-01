import "server-only";
import { cookies } from "next/headers";
import { logger } from "@/utils/logger";
import { LOCALE_COOKIE_NAME, Locale, normalizeLocale } from "./index";

export async function getServerLocale(): Promise<Locale> {
  try {
    const store = await cookies();
    return normalizeLocale(store.get(LOCALE_COOKIE_NAME)?.value);
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      error.digest === "DYNAMIC_SERVER_USAGE"
    ) {
      throw error;
    }
    logger.warn("i18n", "Unable to read locale cookie; defaulting to en", error);
    return "en";
  }
}
