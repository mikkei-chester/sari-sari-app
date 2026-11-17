// Backup: copy the whole database into one file and open the phone's share menu,
// so I can send it to Google Drive, Messenger or email.
import Constants from "expo-constants";
import * as DocumentPicker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { backupDatabaseAsync, deserializeDatabaseAsync, SQLiteDatabase } from "expo-sqlite";

import { localDateText } from "@/dates";
import i18n from "@/i18n";
import { getSetting, setSetting, setUpDatabase, deleteAllProducts } from "@/db";
import { readPhotoBytes, savePhotoBytes } from "@/photos";
import { forgetSnapMemory } from "@/snap";
import { forgetPeeks } from "@/peek";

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

// The whole backup (database + photos + a label) as bytes, ready to be
// written to a file. Used by "Back up now" AND the daily automatic copy.
// Options: photoBudgetBytes = the most photo bytes to put in. Leave it out
// (manual "Back up now") to keep EVERY photo. Gives back the file's bytes and
// how many photos were left out because of the budget.
async function makeBackupBytes(
  db: SQLiteDatabase,
  options: { photoBudgetBytes?: number } = {}
): Promise<{ bytes: Uint8Array; skippedPhotos: number }> {
  let photoBytesTotal = 0; // running total of photo bytes added so far
  let skippedPhotos = 0;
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
    // Photos that a product still uses + Snap reference photos + my GCash/Maya
    // QR pictures (settings).
    // UNION (without ALL) also removes any name that appears twice.
    const rows = await copy.getAllAsync<{ photo: string }>(
      `SELECT photo FROM products WHERE photo IS NOT NULL
       UNION
       SELECT file AS photo FROM snap_photos
       UNION
       SELECT file AS photo FROM snap_nothing
       UNION
       SELECT value AS photo FROM settings
       WHERE key IN ('qr_gcash', 'qr_maya') AND value IS NOT NULL`
    );
    for (const row of rows) {
      const photoBytes = await readPhotoBytes(row.photo);
      if (photoBytes !== null) {
        // Over the budget? Leave this photo out (a smaller one later may still fit).
        if (
          options.photoBudgetBytes !== undefined &&
          photoBytesTotal + photoBytes.length > options.photoBudgetBytes
        ) {
          skippedPhotos += 1;
          continue;
        }
        photoBytesTotal += photoBytes.length;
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
  return { bytes, skippedPhotos };
}

export async function backUpDatabase(db: SQLiteDatabase) {
  // Some phones can't share files (rare). Check first.
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error("Sharing isn't available on this phone.");
  }

  // No budget: the manual backup keeps every photo
  const { bytes } = await makeBackupBytes(db);

  // 2. Save the bytes as a file in the app's cache folder (a temporary place).
  const file = new File(Paths.cache, `sarry-backup-${nowText()}.db`);
  if (file.exists) {
    file.delete(); // a backup from the same minute: replace it
  }
  file.create();
  file.write(bytes);

  // 3. Open the share menu with that file.
  try {
    await Sharing.shareAsync(file.uri, {
      dialogTitle: i18n.t("backupScreen.shareTitle"),
      mimeType: "application/octet-stream", // "just a file", for Android
    });
  } finally {
    // The cache copy has every customer name, phone and utang amount, so
    // delete it once the share menu closes (success or not). A failed
    // delete must never break the share, so it has its own try/catch.
    try {
      if (file.exists) {
        file.delete();
      }
    } catch {
      // nothing we can do; the phone clears the cache folder eventually
    }
  }

  // 4. "Last backup" is NOT set here: Android doesn't tell us if the share
  //    menu was cancelled. The Backup screen asks "Did it save?" and calls
  //    markBackupSaved only on Yes, so "backed up" means it left the phone.
}

// The owner said the backup reached a safe place (Drive, Messenger...):
// remember when, for "Last backup: 3 days ago", the reminder and the setup guide
export async function markBackupSaved(db: SQLiteDatabase) {
  await setSetting(db, "last_backup_at", new Date().toISOString());
}

// ─── Automatic daily backup ───────────────────────────────────────────
// Once a day (the first time Sarry opens that day), a backup is saved in
// the app's OWN folder on this phone: sarry-auto-2026-10-22.db. Only the
// newest 7 are kept. They protect against mistakes (wrong restore, deleted
// things), NOT against losing the phone: "Save to…" sends one to Google
// Drive. (Uninstalling Sarry deletes this folder too.)

const AUTO_KEEP = 7;

// Most photo bytes an automatic copy may hold (40 MB). Phones with little
// memory can freeze if every photo is loaded at once. Set to 0 to test the hint.
const AUTO_PHOTO_BUDGET_BYTES = 40 * 1024 * 1024;

function autoFolder(): Directory {
  return new Directory(Paths.document, "auto-backups");
}

export type AutoBackup = {
  date: string; // "2026-10-22" (local date)
  uri: string; // the file, for Save to… and Restore
};

// The automatic backups on this phone, newest first
export function listAutoBackups(): AutoBackup[] {
  const folder = autoFolder();
  if (!folder.exists) {
    return [];
  }
  const backups: AutoBackup[] = [];
  for (const item of folder.list()) {
    // Only our files: "sarry-auto-" + a date + ".db"
    const match = /^sarry-auto-(\d{4}-\d{2}-\d{2})\.db$/.exec(item.name);
    if (item instanceof File && match !== null) {
      backups.push({ date: match[1], uri: item.uri });
    }
  }
  // "2026-10-22" > "2026-10-21" as text too, so a text sort works for dates.
  // b vs a (not a vs b) = newest first.
  backups.sort((a, b) => b.date.localeCompare(a.date));
  return backups;
}

// Make today's automatic backup if there isn't one yet (and it's switched on).
// Gives back true when a new one was made.
export async function autoBackupIfDue(db: SQLiteDatabase): Promise<boolean> {
  if ((await getSetting(db, "auto_backup")) === "0") {
    return false; // switched off in Backup
  }
  const today = localDateText(new Date());
  const folder = autoFolder();
  if (!folder.exists) {
    folder.create({ intermediates: true });
  }
  const file = new File(folder, `sarry-auto-${today}.db`);
  if (file.exists) {
    return false; // already done today
  }

  // The automatic copy holds everything in memory while it's built, so it
  // only takes photos up to AUTO_PHOTO_BUDGET_BYTES.
  const { bytes, skippedPhotos } = await makeBackupBytes(db, {
    photoBudgetBytes: AUTO_PHOTO_BUDGET_BYTES,
  });
  file.create();
  file.write(bytes);
  // Remember how many photos were left out (0 = none), for a hint on the Backup screen
  await setSetting(db, "auto_backup_photos_skipped", String(skippedPhotos));

  // Keep only the newest 7: delete the rest
  const all = listAutoBackups();
  for (const old of all.slice(AUTO_KEEP)) {
    new File(old.uri).delete();
  }

  await setSetting(db, "auto_backup_at", new Date().toISOString());
  return true;
}

// "Save to…": the phone's share menu with one automatic backup
// (Google Drive, Messenger, Files…)
export async function shareBackupFile(uri: string) {
  await Sharing.shareAsync(uri, {
    dialogTitle: i18n.t("backupScreen.shareTitle"),
    mimeType: "application/octet-stream",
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

// Does this database have a table with this name?
// sqlite_master is SQLite's own list of the tables in a database.
async function hasTable(database: SQLiteDatabase, table: string): Promise<boolean> {
  const row = await database.getFirstAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
    table
  );
  return row !== null;
}

// What's inside a backup file, shown before restoring it
export type BackupPreview = {
  createdAt: string | null; // UTC time text; null = an older backup without a label
  appVersion: string | null;
  products: number;
  customers: number;
  sales: number;
};

// Look inside a backup file WITHOUT changing anything in the app.
// Throws if the file isn't one of our backups.
export async function readBackupPreview(uri: string): Promise<BackupPreview> {
  const bytes = await new File(uri).bytes();
  const backup = await deserializeDatabaseAsync(bytes);
  try {
    if (!(await hasTable(backup, "products"))) {
      throw new Error("This file isn't a Sarry backup. Nothing was changed.");
    }

    // New backups carry their own label (step 1c in backUpDatabase)
    if (await hasTable(backup, "backup_info")) {
      const info = await backup.getFirstAsync<{
        created_at: string;
        app_version: string;
        products: number;
        customers: number;
        sales: number;
      }>("SELECT * FROM backup_info");
      if (info !== null) {
        return {
          createdAt: info.created_at,
          appVersion: info.app_version,
          products: info.products,
          customers: info.customers,
          sales: info.sales,
        };
      }
    }

    // Older backups: no label, so count the rows ourselves.
    // (Very old backups may not have the utang tables or the `archived`
    // column yet: so count ALL products, and 0 customers if there's no table.)
    const products = await backup.getFirstAsync<{ n: number }>(
      "SELECT COUNT(*) AS n FROM products"
    );
    const sales = await backup.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM sales");
    let customerCount = 0;
    if (await hasTable(backup, "customers")) {
      const customers = await backup.getFirstAsync<{ n: number }>(
        "SELECT COUNT(*) AS n FROM customers"
      );
      customerCount = customers !== null ? customers.n : 0;
    }
    return {
      createdAt: null,
      appVersion: null,
      products: products !== null ? products.n : 0,
      customers: customerCount,
      sales: sales !== null ? sales.n : 0,
    };
  } finally {
    await backup.closeAsync();
  }
}

// ─── Safety copies (undo a restore, undo Start fresh) ─────────────────

// Right before a restore, the app's current data is saved here, inside the
// app's own folder (Paths.document is kept; Paths.cache can be cleared).
function safetyCopyFile(): File {
  return new File(Paths.document, "before-restore.db");
}

// Start fresh has its OWN safety copy. With one shared file, a restore right
// after Start fresh (or the other way round) wrote over the other's undo.
function startFreshCopyFile(): File {
  return new File(Paths.document, "before-start-fresh.db");
}

// Save the app's current data as a safety copy (the restore one by default)
async function saveSafetyCopy(db: SQLiteDatabase, safety: File = safetyCopyFile()) {
  const currentBytes = await db.serializeAsync();
  if (safety.exists) {
    safety.delete();
  }
  safety.create();
  safety.write(currentBytes);
}

// Start fresh: a safety copy first, so Undo on the Backup screen can bring it
// all back, then everything made from products goes. The photo files stay on
// the phone: the safety copy holds only the data, not the pictures.
export async function deleteAllProductsSafely(db: SQLiteDatabase) {
  await saveSafetyCopy(db, startFreshCopyFile());
  await deleteAllProducts(db);
  forgetSnapMemory(); // Snap keeps photo numbers in memory
  forgetPeeks(); // product / customer screens' "last seen" memory
}

// Is there a safety copy to go back to?
export function hasUndoRestore(): boolean {
  return safetyCopyFile().exists;
}

// Is there a Start fresh copy to go back to?
export function hasUndoStartFresh(): boolean {
  return startFreshCopyFile().exists;
}

// Bring back the products from before Start fresh. It's a restore, so the
// empty store goes into the restore safety copy ("Undo last restore" swaps
// back). The Start fresh copy is then used up: deleted, so its button hides.
export async function undoStartFresh(db: SQLiteDatabase) {
  const file = startFreshCopyFile();
  if (!file.exists) {
    throw new Error("There's no earlier data to go back to.");
  }
  await restoreDatabase(db, file.uri);
  file.delete();
}

// Go back to the data from before the last restore.
// This is itself a restore, so it saves a new safety copy first:
// tapping Undo twice swaps back again.
export async function undoLastRestore(db: SQLiteDatabase) {
  const file = safetyCopyFile();
  if (!file.exists) {
    throw new Error("There's no earlier data to go back to.");
  }
  await restoreDatabase(db, file.uri);
}

// Replace EVERYTHING in the app's database with the backup file at `uri`.
// Checks the file first: if it isn't one of our backups, nothing is changed.
export async function restoreDatabase(db: SQLiteDatabase, uri: string) {
  // 1. Read the file as bytes (the reverse of backUpDatabase)
  const bytes = await new File(uri).bytes();

  // 2. Open those bytes as a temporary database in memory.
  //    If the file isn't a database at all, this throws and we stop here.
  const backup = await deserializeDatabaseAsync(bytes);

  // "Last backup" belongs to this phone, not to the file: keep it
  const lastBackupAt = await getSetting(db, "last_backup_at");

  try {
    // 3. Safety check: our backups always have a `products` table.
    if (!(await hasTable(backup, "products"))) {
      throw new Error("This file isn't a Sarry backup. Nothing was changed.");
    }

    // 3a. Save the app's CURRENT data as the safety copy, so a wrong restore
    //     can be undone. (The file's bytes were already read in step 1, so
    //     this is safe even when undoing from this same file.)
    await saveSafetyCopy(db);

    // 3b. Put the photos back in the photo folder (older backups have no
    //     backup_photos table: then there's simply nothing to put back)
    if (await hasTable(backup, "backup_photos")) {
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
  // Other data now: the "last seen" products / customers may not exist any more
  forgetPeeks();

  // 7. Put this phone's "last backup" time back (the copy brought the file's own)
  await setSetting(db, "last_backup_at", lastBackupAt);

  // 8. Snap's memory still holds the old data's photos and right picks
  forgetSnapMemory();
}
