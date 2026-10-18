// Backup: copy the whole database into one file and open the phone's share menu,
// so I can send it to Google Drive, Messenger or email.
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { backupDatabaseAsync, deserializeDatabaseAsync, SQLiteDatabase } from "expo-sqlite";

import { setUpDatabase } from "@/db";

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

// ─── Restore ──────────────────────────────────────────────────────────

// Open the phone's file picker. Gives back the chosen file's address (uri),
// or null if the user cancelled.
export async function pickBackupFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "*/*", // .db files have no standard type, so allow any file
    copyToCacheDirectory: true, // make a copy the app is allowed to read
  });

  if (result.canceled) {
    return null;
  }
  return result.assets[0].uri;
}

// Replace EVERYTHING in the app's database with the backup file at `uri`.
// Checks the file first: if it isn't one of our backups, nothing is changed.
export async function restoreDatabase(db: SQLiteDatabase, uri: string) {
  // 1. Read the file as bytes (the reverse of backUpDatabase)
  const bytes = await new File(uri).bytes();

  // 2. Open those bytes as a temporary database in memory.
  //    If the file isn't a database at all, this throws and we stop here.
  const backup = await deserializeDatabaseAsync(bytes);

  try {
    // 3. Safety check: our backups always have a `products` table.
    //    sqlite_master is SQLite's own list of the tables in a database.
    const productsTable = await backup.getFirstAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'products'"
    );
    if (productsTable === null) {
      throw new Error("This file isn't a Sari-Sari backup. Nothing was changed.");
    }

    // 4. Copy the whole backup over the app's database, in one step
    //    (SQLite's own copy, so it never ends up half copied).
    await backupDatabaseAsync({ sourceDatabase: backup, destDatabase: db });
  } finally {
    // `finally` runs whether the try worked or threw: always close the temporary database
    await backup.closeAsync();
  }

  // 5. An older backup may miss newer tables/columns. Running the setup again
  //    adds them (CREATE TABLE IF NOT EXISTS + the migrations).
  await setUpDatabase(db);
}
