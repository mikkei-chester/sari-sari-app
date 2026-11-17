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

// Redraw the widgets a few seconds after a sale (afterSale in src/celebrate.ts
// calls this), so the home screen shows the new total even while Sarry stays
// open. Selling 5 items in a row restarts the wait each time, so the widgets
// redraw ONCE after the rush, not 5 times in the middle of it.
const SALE_WAIT_MS = 3000;
let saleTimer: ReturnType<typeof setTimeout> | null = null; // the waiting redraw, if any

export function refreshWidgetSoon(db: SQLiteDatabase) {
  if (!widgetAvailable()) {
    return;
  }
  if (saleTimer !== null) {
    clearTimeout(saleTimer); // a newer sale: start the wait again
  }
  saleTimer = setTimeout(() => {
    saleTimer = null;
    // No await here: setTimeout doesn't wait for a Promise, so .catch
    // handles a failed redraw instead of leaving an unhandled error
    updateSarryWidget(db).catch((error) => console.log("Couldn't update the widget:", error));
  }, SALE_WAIT_MS);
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
        // info = this widget's size on the home screen (height and width in dp)
        renderWidget: (info: { height: number; width: number }) => renderWidgetByName(name, data, info.height, info.width),
      });
    } catch (error) {
      console.log(`Couldn't update the ${name} widget:`, error);
    }
  }
}
