// Backup: copy the whole database into one file and open the phone's share menu,
// so I can send it to Google Drive, Messenger or email.
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { SQLiteDatabase } from "expo-sqlite";

// Today's date as text, e.g. "2026-10-18" (phone's own time zone)
function todayText(): string {
  const now = new Date();
  const year = now.getFullYear();
  // getMonth() counts from 0 (January = 0), so add 1.
  // padStart(2, "0") turns "7" into "07".
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function backUpDatabase(db: SQLiteDatabase) {
  // Some phones can't share files (rare). Check first.
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error("Sharing isn't available on this phone.");
  }

  // 1. Get the whole database as bytes (a Uint8Array = a list of numbers 0–255).
  //    This includes changes SQLite hasn't moved into the main file yet.
  const bytes = await db.serializeAsync();

  // 2. Save the bytes as a file in the app's cache folder (a temporary place).
  const file = new File(Paths.cache, `sari-sari-backup-${todayText()}.db`);
  if (file.exists) {
    file.delete(); // a backup from earlier today: replace it
  }
  file.create();
  file.write(bytes);

  // 3. Open the share menu with that file.
  await Sharing.shareAsync(file.uri, {
    dialogTitle: "Save the backup somewhere safe",
    mimeType: "application/octet-stream", // "just a file", for Android
  });
}
