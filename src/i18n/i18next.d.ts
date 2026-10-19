// Tells TypeScript which keys exist, so t("home.scanToSel") (a typo) is a
// red error instead of showing the key on the phone.
// "declare module" ADDS our info to i18next's own types.
import "i18next";

import { en } from "@/i18n/en";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: {
      translation: typeof en;
    };
  }
}
