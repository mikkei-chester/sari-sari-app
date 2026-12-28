import { SQLiteDatabase } from "expo-sqlite";

import { getSetting, setSetting } from "@/db";
import { sarryAlert } from "@/dialog";
import i18n from "@/i18n";

// The first time a customer is added: say where the names are kept (only on
// this phone). Shown once, then the setting remembers it.
const SEEN_KEY = "utang_privacy_seen";

export async function showUtangPrivacyOnce(db: SQLiteDatabase) {
  try {
    if ((await getSetting(db, SEEN_KEY)) === "1") {
      return;
    }
    await setSetting(db, SEEN_KEY, "1");
    sarryAlert(i18n.t("utang.privacyTitle"), i18n.t("utang.privacyText"));
  } catch (error) {
    // Only a note: the customer is already saved, so never stop for it
    console.log("Couldn't show the utang privacy note:", error);
  }
}
