"use no memo";
// "use no memo" must stay the FIRST line (see SarryWidget.tsx).

import type { WidgetRepresentation } from "react-native-android-widget";

import { MoreWidgetKind, renderMoreWidget } from "@/widget/MoreWidgets";
import { renderSarryWidget, renderSarryWidgetSmall } from "@/widget/SarryWidget";
import { renderStreakWidget } from "@/widget/StreakWidget";
import { WIDGET_NAMES, WidgetData } from "@/widget/widgetData";

// Draw the widget with this name (WIDGET_NAMES in widgetData.ts).
// Used by taskHandler.tsx (Android asks) and widget.ts (the app asks).
// height / width = the widget's size on the home screen, in dp.
export function renderWidgetByName(
  name: string,
  data: WidgetData | null,
  height: number,
  width: number
): WidgetRepresentation {
  if (name === WIDGET_NAMES.todaySmall) {
    return renderSarryWidgetSmall(data, height, width);
  }
  if (name === WIDGET_NAMES.streak) {
    return renderStreakWidget(data, height, width);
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
  } else if (name === WIDGET_NAMES.expiring) {
    kind = "expiring";
  }
  return renderMoreWidget(kind, data, height, width);
}
