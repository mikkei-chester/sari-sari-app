---
date: 2026-11-03
status: decided
---
# Android widget with react-native-android-widget

## Question
Mikkei asked for a home screen widget. A widget needs native code (Android draws it inside the home screen app, outside our JS), so it needs a library or our own Kotlin.

## Options
- `expo-widgets` (Expo's own): iOS only (SDK 57 docs).
- `react-native-android-widget` 0.26: widgets in JSX (FlexWidget / TextWidget), Expo config plugin, new architecture, `expo >= 54`.
- Own Kotlin with Jetpack Glance + a config plugin: most control, most work.

## Decision
`react-native-android-widget` (added with `npx expo install`). Mikkei picked the content: **Today + 2 buttons** (sales, items sold, low stock; Scan to sell, Utang; tap = open Sarry; ₱••• when Hide money is on).
- `index.ts` is the app's entry now (`package.json` "main"); it imports `expo-router/entry` and registers the widget task only if `TurboModuleRegistry.get("AndroidWidget")` exists (Expo Go and older builds skip it: the library's `getEnforcing` would crash there).
- Refresh: when the widget is added, every 30 min (Android's minimum), and when you leave Sarry (`WidgetRefresh` in `_layout.tsx`).
- Cost: one library; APK size not measured yet (check on the next build). Needs a new Sarry Dev / APK build to show up.

## Why
JSX for the widget fits how Sarry is written, the Expo plugin means no hand-made native folders, and the guard keeps Expo Go working.
- Links: Sarry Dev has its own scheme `sarisariapp-dev` (app.config.js) and the widget builds its links with `Linking.createURL`, so with both apps installed a button never asks "Sarry or Sarry Dev?". Needs the next Sarry Dev build.
