import { useSQLiteContext } from "expo-sqlite";
import { useEffect } from "react";
import { AppState } from "react-native";

import { updateSarryWidget, widgetAvailable } from "@/widget/widget";

// Keeps the home screen widget fresh: once when Sarry starts, and every time
// you leave Sarry (to the home screen, another app, or the phone locks), so
// the widget shows the sales you just made. Draws nothing.
export default function WidgetRefresh() {
  const db = useSQLiteContext();

  useEffect(() => {
    // Expo Go / an older build: no widget, nothing to do
    if (!widgetAvailable()) {
      return;
    }
    function refresh() {
      updateSarryWidget(db).catch((error) => console.log("Couldn't update the widget:", error));
    }
    refresh();
    // AppState says when the app goes to the back ("background") or comes back
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") {
        refresh();
      }
    });
    return () => subscription.remove();
  }, []);

  return null;
}
