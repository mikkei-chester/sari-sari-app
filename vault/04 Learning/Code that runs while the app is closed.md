---
date: 2026-11-03
confidence: 1
---
# Code that runs while the app is closed

## In my own words
A home screen widget is drawn by the home screen app, not by Sarry. When Android wants to redraw it (added, every 30 minutes), it wakes up a bit of Sarry's JavaScript with no screen: a "task handler". That code can't use React screens, hooks or the app's open database: it opens the database itself, reads, closes it, and hands back the widget's picture.

## Smallest example
```ts
// index.ts (the app's first file)
import "expo-router/entry"; // the normal app
registerWidgetTaskHandler(async (props) => {
  const db = await openDatabaseAsync("sari-sari.db", { useNewConnection: true });
  const data = await getWidgetData(db);
  await db.closeAsync();
  props.renderWidget(renderSarryWidget(data));
});
```

## Where I used it
`index.ts`, `src/widget/taskHandler.tsx` (closed app), `src/widget/widget.ts` + `src/components/WidgetRefresh.tsx` (open app asks for a redraw when you leave it).

## Gotchas
- Native code that isn't in the build (Expo Go) crashes on import: check `TurboModuleRegistry.get("AndroidWidget")` first and `require` inside the `if`.
- No hooks, no `useSQLiteContext` there: there's no React screen.
- Android won't redraw more often than every 30 minutes by itself; the app has to ask.
- Open the database with `{ useNewConnection: true }`. Without it, when the app is open, the widget borrows the app's connection and later closes it: every save fails ([[Couldn't save - NativeDatabase.prepareAsync NullPointerException]]).
- The widget file needs `"use no memo";` as its first line, or the React Compiler breaks it ([[React Compiler and use no memo]]).
