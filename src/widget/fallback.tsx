"use no memo";
// "use no memo" must stay the FIRST line: it turns the React Compiler off
// for this file. The widget library calls the widget as a plain function
// (not inside React), and compiled code crashes there: a blank widget.

import { FlexWidget, TextWidget, WidgetRepresentation } from "react-native-android-widget";

// A bare-bones widget that only uses the widget library itself: no theme,
// no translations, no database. If the real widget can't be drawn (an error
// anywhere in its code), Android still gets THIS, so the widget is never a
// blank, invisible box. The reason is printed small so we can see what broke
// without a cable. Tapping it opens Sarry.
//
// Colors are written out ("#rrggbb") on purpose: the theme file could be the
// very thing that failed.
export function renderFallbackWidget(reason: string): WidgetRepresentation {
  const short = reason.length > 110 ? reason.slice(0, 110) + "..." : reason;
  const widget = (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: "match_parent",
        width: "match_parent",
        justifyContent: "center",
        alignItems: "center",
        padding: 12,
        backgroundColor: "#ffffff",
        borderRadius: 22,
      }}
    >
      <TextWidget text="Open Sarry" style={{ fontSize: 16, color: "#1b7f4b", fontWeight: "600" }} />
      <TextWidget text={short} maxLines={3} style={{ fontSize: 10, color: "#7d8380" }} />
    </FlexWidget>
  );
  return { light: widget, dark: widget };
}
