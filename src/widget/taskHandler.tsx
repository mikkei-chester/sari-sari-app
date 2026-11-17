import { openDatabaseAsync } from "expo-sqlite";
import type { WidgetTaskHandlerProps } from "react-native-android-widget";

import { renderWidgetByName } from "@/widget/renderWidget";
import { getWidgetData, WidgetData } from "@/widget/widgetData";

// Android calls this when the widget is placed, every 30 minutes, when it's
// resized, and when the app asks (src/widget/widget.ts). It can run while
// Sarry is CLOSED, so it opens the database itself (the same file the app
// uses, see SQLiteProvider in src/app/_layout.tsx), reads, and closes it.
// Registered in index.ts.
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  // Removed from the home screen: nothing to draw. Taps are handled by
  // Android itself (OPEN_APP / OPEN_URI), so they never come here.
  if (props.widgetAction === "WIDGET_DELETED" || props.widgetAction === "WIDGET_CLICK") {
    return;
  }

  let data: WidgetData | null = null;
  try {
    // useNewConnection: the widget gets its OWN connection to the file.
    // Without it, when the app is open, expo-sqlite hands the widget the
    // app's connection, and when the widget's copy is thrown away later it
    // also breaks the app's: every save then fails with
    // "NativeDatabase.prepareAsync ... NullPointerException".
    const db = await openDatabaseAsync("sari-sari.db", { useNewConnection: true });
    try {
      data = await getWidgetData(db);
    } finally {
      // `finally` runs whether reading worked or not: always close it
      await db.closeAsync();
    }
  } catch (error) {
    // e.g. Sarry was never opened, so there are no tables yet:
    // the widget shows "Open Sarry"
    console.log("Couldn't read the widget data:", error);
  }
  // Each widget on the home screen comes here on its own, with its name
  // ("SarryToday", "SarryLowStock", ...) and size
  props.renderWidget(renderWidgetByName(props.widgetInfo.widgetName, data, props.widgetInfo.height, props.widgetInfo.width));
}
