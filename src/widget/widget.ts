import { SQLiteDatabase } from "expo-sqlite";
import { Platform, TurboModuleRegistry } from "react-native";

import { getWidgetData, WIDGET_NAME } from "@/widget/widgetData";

// Is the widget's native part in this build? Only on Android, and only in a
// build made after react-native-android-widget was added: NOT in Expo Go
// or an older Sarry Dev build. (The library loads its native part with
// getEnforcing, which crashes when it's missing, so always check here first.)
export function widgetAvailable(): boolean {
  return Platform.OS === "android" && TurboModuleRegistry.get("AndroidWidget") !== null;
}

// Redraw the widget with fresh numbers (if one is on the home screen).
// `require` inside the function, not `import` at the top: the library is
// only loaded when its native part is really there.
export async function updateSarryWidget(db: SQLiteDatabase) {
  if (!widgetAvailable()) {
    return;
  }
  const { requestWidgetUpdate } = require("react-native-android-widget");
  const { renderSarryWidget } = require("@/widget/SarryWidget");
  const data = await getWidgetData(db);
  await requestWidgetUpdate({
    widgetName: WIDGET_NAME,
    renderWidget: () => renderSarryWidget(data),
  });
}
