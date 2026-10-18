---
confidence: 1
topic: react-native
---
# Files and sharing

## In my own words (one or two sentences)
A file is just bytes (a `Uint8Array`, numbers 0–255). `expo-file-system` writes bytes to a file on the phone, and `expo-sharing` opens the phone's share menu for that file.

## Smallest example
```ts
const bytes = await db.serializeAsync();
const file = new File(Paths.cache, "backup.db");
file.create();
file.write(bytes);
await Sharing.shareAsync(file.uri);
```

## Where I used it in the app
- `src/backup.ts`: Back up data link at the bottom of the list ([[Backup before barcode and utang]])

## Gotchas
- `Paths.cache` = temporary folder the phone may clear. Fine here, because the file gets shared right away.
- `file.create()` fails if the file already exists. Delete it first.
- New native libraries: stop the Expo server, `npx expo install ...`, start again.
