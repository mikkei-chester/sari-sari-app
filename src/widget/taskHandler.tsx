import { openDatabaseAsync } from "expo-sqlite";
import type { WidgetTaskHandlerProps } from "react-native-android-widget";

import { renderSarryWidget } from "@/widget/SarryWidget";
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
    const db = await openDatabaseAsync("sari-sari.db");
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
  props.renderWidget(renderSarryWidget(data));
}
