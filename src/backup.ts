// Backup: copy the whole database into one file and open the phone's share menu,
// so I can send it to Google Drive, Messenger or email.
import Constants from "expo-constants";
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { backupDatabaseAsync, deserializeDatabaseAsync, SQLiteDatabase } from "expo-sqlite";

import { setSetting, setUpDatabase } from "@/db";
import { readPhotoBytes, savePhotoBytes } from "@/photos";

// Now as text for a file name, e.g. "2026-10-18-1430" (phone's own time zone).
// The time is in it so two backups on the same day don't replace each other.
function nowText(): string {
  const now = new Date();
  const year = now.getFullYear();
  // getMonth() counts from 0 (January = 0), so add 1.
  // padStart(2, "0") turns "7" into "07".
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}-${hours}${minutes}`;
}

export async function backUpDatabase(db: SQLiteDatabase) {
  // Some phones can't share files (rare). Check first.
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error("Sharing isn't available on this phone.");
  }

  // 1. Get the whole database as bytes (a Uint8Array = a list of numbers 0–255).
  //    This includes changes SQLite hasn't moved into the main file yet.
  const dbBytes = await db.serializeAsync();

  // 1b. Put the product photos INSIDE the backup: open a temporary copy of the
  //     database, add a `backup_photos` table with each photo's bytes
  //     (a BLOB = raw bytes in a column), then turn the copy into bytes again.
  //     The app's real database never gets this extra table.
  const copy = await deserializeDatabaseAsync(dbBytes);
  let bytes: Uint8Array;
  try {
    await copy.execAsync(
      "CREATE TABLE backup_photos (name TEXT PRIMARY KEY, data BLOB NOT NULL)"
    );
    // Photos that a product still uses + my GCash/Maya QR pictures (settings).
    // UNION (without ALL) also removes any name that appears twice.
    const rows = await copy.getAllAsync<{ photo: string }>(
      `SELECT photo FROM products WHERE photo IS NOT NULL
       UNION
       SELECT value AS photo FROM settings
       WHERE key IN ('qr_gcash', 'qr_maya') AND value IS NOT NULL`
    );
    for (const row of rows) {
      const photoBytes = await readPhotoBytes(row.photo);
      if (photoBytes !== null) {
        await copy.runAsync(
          "INSERT INTO backup_photos (name, data) VALUES (?, ?)",
          row.photo,
          photoBytes
        );
      }
    }

    // 1c. A label inside the file: when it was made, by which app version,
    //     and how much is in it. Restore shows this before replacing anything.
    //     (One row only. Older backups don't have this table.)
    await copy.execAsync(
      `CREATE TABLE backup_info (
        created_at TEXT NOT NULL,
        app_version TEXT NOT NULL,
        products INTEGER NOT NULL,
        customers INTEGER NOT NULL,
        sales INTEGER NOT NULL
      )`
    );
    await copy.runAsync(
      `INSERT INTO backup_info (created_at, app_version, products, customers, sales)
       VALUES (
         ?, ?,
         (SELECT COUNT(*) FROM products WHERE archived = 0),
         (SELECT COUNT(*) FROM customers),
         (SELECT COUNT(*) FROM sales)
       )`,
      new Date().toISOString(), // UTC time, like the rest of the database
      Constants.expoConfig?.version ?? "unknown" // "1.0.1" from app.json
    );

    bytes = await copy.serializeAsync();
  } finally {
    await copy.closeAsync();
  }

  // 2. Save the bytes as a file in the app's cache folder (a temporary place).
  const file = new File(Paths.cache, `sarry-backup-${nowText()}.db`);
  if (file.exists) {
    file.delete(); // a backup from the same minute: replace it
  }
  file.create();
  file.write(bytes);

  // 3. Open the share menu with that file.
  await Sharing.shareAsync(file.uri, {
    dialogTitle: "Save the backup somewhere safe",
    mimeType: "application/octet-stream", // "just a file", for Android
  });

  // 4. Remember when, for "Last backup: 3 days ago".
  //    (Android doesn't tell us if the share menu was cancelled, so this
  //    means "the backup file was made and offered".)
  await setSetting(db, "last_backup_at", new Date().toISOString());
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

    // 3b. Put the photos back in the photo folder (older backups have no
    //     backup_photos table: then there's simply nothing to put back)
    const photosTable = await backup.getFirstAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'backup_photos'"
    );
    if (photosTable !== null) {
      const photos = await backup.getAllAsync<{ name: string; data: Uint8Array }>(
        "SELECT name, data FROM backup_photos"
      );
      for (const photo of photos) {
        savePhotoBytes(photo.name, photo.data);
      }
    }

    // 4. Copy the whole backup over the app's database, in one step
    //    (SQLite's own copy, so it never ends up half copied).
    await backupDatabaseAsync({ sourceDatabase: backup, destDatabase: db });
  } finally {
    // `finally` runs whether the try worked or threw: always close the temporary database
    await backup.closeAsync();
  }

  // 5. The photos are in their folder now, so the app doesn't need the
  //    backup_photos table that came along with the copy. backup_info is
  //    only the file's label, so it goes too.
  await db.execAsync("DROP TABLE IF EXISTS backup_photos");
  await db.execAsync("DROP TABLE IF EXISTS backup_info");

  // 6. An older backup may miss newer tables/columns. Running the setup again
  //    adds them (CREATE TABLE IF NOT EXISTS + the migrations).
  await setUpDatabase(db);
}
