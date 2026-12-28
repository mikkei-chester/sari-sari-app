import Constants from "expo-constants";
import { Linking, Platform, Share } from "react-native";

import { messengerLink, PAGE_LINK, PhoneInfo, ReportKind, reportMessage } from "@/report";

// The phone parts of "Report a problem" (the words are in src/report.ts).

// Which Sarry and which phone, for the message
export function thisPhone(): PhoneInfo {
  let system = "?";
  let model = "?";
  // Only Android has Release ("15") and Model ("Infinix X6851")
  if (Platform.OS === "android") {
    system = `Android ${Platform.constants.Release}`;
    model = Platform.constants.Model;
  } else if (Platform.OS === "ios") {
    system = `iOS ${Platform.Version}`;
    model = Platform.constants.interfaceIdiom === "pad" ? "iPad" : "iPhone";
  }
  return {
    version: Constants.expoConfig?.version ?? "?",
    build: String(Constants.expoConfig?.android?.versionCode ?? "?"),
    system: system,
    model: model,
  };
}

// Open Messenger with the message started. If the phone can't: Sarry's
// Facebook page, and if that fails too, the phone's own share menu.
export async function openReport(kind: ReportKind) {
  const message = reportMessage(kind, thisPhone());
  try {
    await Linking.openURL(messengerLink(message));
  } catch {
    try {
      await Linking.openURL(PAGE_LINK);
    } catch {
      await Share.share({ message: message });
    }
  }
}
