// The app's starting file (package.json "main"). Before the widget, this was
// "expo-router/entry" itself; it still starts the app the same way.
import "expo-router/entry";

import { Platform, TurboModuleRegistry } from "react-native";

// The home screen widget (src/widget/): Android may run this code while the
// app is closed, to draw the widget. Only where the widget's native part is
// in the build: Expo Go and older Sarry Dev builds skip it (loading the
// library there would crash). `require` = load it only inside this `if`.
if (Platform.OS === "android" && TurboModuleRegistry.get("AndroidWidget") !== null) {
  const { registerWidgetTaskHandler } = require("react-native-android-widget");

  // The real handler is loaded INSIDE try/catch, each time. If anything in it
  // fails (even loading its files), the widget draws a small fallback with the
  // reason, instead of staying blank.
  registerWidgetTaskHandler(async (props: unknown) => {
    try {
      const { widgetTaskHandler } = require("./src/widget/taskHandler");
      await widgetTaskHandler(props);
    } catch (error) {
      console.log("The widget couldn't be drawn:", error);
      try {
        const { renderFallbackWidget } = require("./src/widget/fallback");
        (props as { renderWidget: (widget: unknown) => void }).renderWidget(renderFallbackWidget(String(error)));
      } catch (fallbackError) {
        console.log("Even the fallback widget failed:", fallbackError);
      }
    }
  });
}
