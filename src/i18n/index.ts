// Translations: i18next picks the words for the chosen language.
//
// In a screen:
//   const { t } = useTranslation();      // from "react-i18next"
//   <Text>{t("home.scanToSell")}</Text>  // "Scan to sell"
// When the language changes, every screen using t() redraws by itself.
import { getLocales } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { ceb } from "@/i18n/ceb";
import { en } from "@/i18n/en";
import { tl } from "@/i18n/tl";

// The languages the app knows. "system" = follow the phone's language.
export type LanguageSetting = "system" | "en" | "tl" | "ceb";

// For the Settings screen: each language's name in ITSELF, so anyone can find theirs
export const LANGUAGES: { value: "en" | "tl" | "ceb"; name: string }[] = [
  { value: "en", name: "English" },
  { value: "tl", name: "Tagalog" },
  { value: "ceb", name: "Bisaya" },
];

// The phone's language, if we have it; otherwise English.
// Tagalog phones can say "tl" or "fil" (Filipino).
function phoneLanguage(): "en" | "tl" | "ceb" {
  const code = getLocales()[0].languageCode;
  if (code === "tl" || code === "fil") {
    return "tl";
  }
  if (code === "ceb") {
    return "ceb";
  }
  return "en";
}

// Turn the saved setting into a real language
export function resolveLanguage(setting: LanguageSetting): "en" | "tl" | "ceb" {
  return setting === "system" ? phoneLanguage() : setting;
}

// Start i18next ONCE, when this file is first imported (in _layout.tsx).
// Until the saved setting is loaded, it uses the phone's language.
i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    tl: { translation: tl },
    ceb: { translation: ceb },
  },
  lng: phoneLanguage(),
  fallbackLng: "en", // a word missing in Tagalog/Bisaya → show the English one
  interpolation: {
    escapeValue: false, // React already makes text safe; don't do it twice
  },
});

export default i18n;
