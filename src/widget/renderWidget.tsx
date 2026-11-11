"use no memo";
// "use no memo" must stay the FIRST line (see SarryWidget.tsx).

import type { WidgetRepresentation } from "react-native-android-widget";

import { MoreWidgetKind, renderMoreWidget } from "@/widget/MoreWidgets";
import { renderSarryWidget, renderSarryWidgetSmall } from "@/widget/SarryWidget";
import { WIDGET_NAMES, WidgetData } from "@/widget/widgetData";

// Draw the widget with this name (WIDGET_NAMES in widgetData.ts).
// Used by taskHandler.tsx (Android asks) and widget.ts (the app asks).
// height = the widget's height on the home screen, in dp.
export function renderWidgetByName(name: string, data: WidgetData | null, height: number): WidgetRepresentation {
  if (name === WIDGET_NAMES.todaySmall) {
    return renderSarryWidgetSmall(data);
  }
  // No data yet (Sarry never opened): every widget shows the "Open Sarry" card
  if (data === null || name === WIDGET_NAMES.today) {
    return renderSarryWidget(data, height);
  }
  let kind: MoreWidgetKind = "quickScan";
  if (name === WIDGET_NAMES.lowStock) {
    kind = "lowStock";
  } else if (name === WIDGET_NAMES.utang) {
    kind = "utang";
  } else if (name === WIDGET_NAMES.closeDay) {
    kind = "closeDay";
  }
  return renderMoreWidget(kind, data, height);
}
