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
  const { widgetTaskHandler } = require("./src/widget/taskHandler");
  registerWidgetTaskHandler(widgetTaskHandler);
}
