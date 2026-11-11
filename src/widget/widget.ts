import { SQLiteDatabase } from "expo-sqlite";
import { Platform, TurboModuleRegistry } from "react-native";

import { getWidgetData, WIDGET_NAMES } from "@/widget/widgetData";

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
  const { renderWidgetByName } = require("@/widget/renderWidget");
  // Read once, then redraw every kind of Sarry widget with the same numbers.
  // A kind that isn't on the home screen is skipped by the library.
  const data = await getWidgetData(db);
  for (const name of Object.values(WIDGET_NAMES)) {
    // try/catch for each one: a build made before the newer widgets doesn't
    // know their names, and that must not stop the others from updating
    try {
      await requestWidgetUpdate({
        widgetName: name,
        // info = this widget's size on the home screen
        renderWidget: (info: { height: number }) => renderWidgetByName(name, data, info.height),
      });
    } catch (error) {
      console.log(`Couldn't update the ${name} widget:`, error);
    }
  }
}
