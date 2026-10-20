import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";

import {
  backUpDatabase,
  BackupPreview,
  hasUndoRestore,
  pickBackupFile,
  readBackupPreview,
  restoreDatabase,
  undoLastRestore,
} from "@/backup";
import Button from "@/components/Button";
import Card from "@/components/Card";
import { usePinGate } from "@/components/PinGate";
import { getSetting } from "@/db";
import { daysSince, localDateText } from "@/dates";
import { exportDailySummaryCsv, exportProductsCsv, exportSalesCsv } from "@/export";
import { Theme, useStyles, useTheme } from "@/useTheme";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// A UTC time text from the database → "Oct 19, 2026, 2:30 PM" (phone's time)
function formatDateTime(isoText: string): string {
  const date = new Date(isoText); // new Date() turns UTC text into the phone's own time
  let hours = date.getHours();
  const amPm = hours < 12 ? "AM" : "PM";
  hours = hours % 12; // 13 → 1, 0 → 0
  if (hours === 0) {
    hours = 12; // midnight and noon are "12", not "0"
  }
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}, ${hours}:${minutes} ${amPm}`;
}

// How many whole days ago a UTC time text was (0 = today)
function daysAgoOf(isoText: string): number {
  // daysSince counts today as 1, so take 1 away
  return daysSince(localDateText(new Date(isoText))) - 1;
}

// The preview text shown before restoring, e.g.
// "Backup from Oct 19, 2026, 2:30 PM\n48 products · 6 customers · 1,203 sales"
function describePreview(preview: BackupPreview): string {
  const when =
    preview.createdAt !== null
      ? `Backup from ${formatDateTime(preview.createdAt)}`
      : "An older backup (no date inside)";
  // "1 product" but "2 products": add the "s" only when it's not 1
  function countOf(count: number, word: string): string {
    return `${count.toLocaleString()} ${word}${count === 1 ? "" : "s"}`;
  }
  const counts =
    `${countOf(preview.products, "product")} · ` +
    `${countOf(preview.customers, "customer")} · ` +
    `${countOf(preview.sales, "sale")}`;
  return `${when}\n${counts}`;
}

// This file is the route "/backup": everything about keeping the data safe.
export default function BackupScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const db = useSQLiteContext();
  const { askPin, pinModal } = usePinGate();
  // UTC time text of the last backup made on this phone (null = never)
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  // Is there a safety copy from before the last restore?
  const [canUndo, setCanUndo] = useState(false);

  async function load() {
    try {
      setLastBackupAt(await getSetting(db, "last_backup_at"));
      setCanUndo(hasUndoRestore());
    } catch (error) {
      console.log("Couldn't load the backup info:", error);
    }
  }

  // Fresh every time the screen shows
  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function handleBackup() {
    try {
      await backUpDatabase(db);
      await load(); // show the new "Last backup" time
    } catch (error) {
      Alert.alert("Couldn't back up", String(error));
    }
  }

  // Restore: pick a file → look inside it → strong warning with what's in it → replace
  async function handleRestore() {
    try {
      const uri = await pickBackupFile();
      if (uri === null) {
        return; // cancelled the file picker
      }
      // Throws if the file isn't one of our backups (then nothing changes)
      const preview = await readBackupPreview(uri);
      confirmRestore(uri, preview);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert("Couldn't open the file", message);
    }
  }

  function confirmRestore(uri: string, preview: BackupPreview) {
    Alert.alert(
      "Replace ALL data?",
      describePreview(preview) +
        "\n\nThis REPLACES every product, sale and utang in the app with this backup. " +
        "(You can undo it right after with \"Undo last restore\".)",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Back up first",
          // Make a backup, then show this same question again
          onPress: async () => {
            await handleBackup();
            confirmRestore(uri, preview);
          },
        },
        { text: "Replace", style: "destructive", onPress: () => doRestore(uri) },
      ]
    );
  }

  async function doRestore(uri: string) {
    try {
      await restoreDatabase(db, uri);
      await load();
      // The other screens reload by themselves when we go back (useFocusEffect)
      Alert.alert("Restored", "The app now has the data from the backup.");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert("Couldn't restore", message);
    }
  }

  function confirmUndo() {
    Alert.alert(
      "Undo last restore?",
      "This brings back the data the app had right before the last restore. " +
        "(Tap it again to switch back.)",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Undo restore", style: "destructive", onPress: doUndo },
      ]
    );
  }

  async function doUndo() {
    try {
      await undoLastRestore(db);
      await load();
      Alert.alert("Done", "The data from before the restore is back.");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert("Couldn't undo", message);
    }
  }

  // Export: ask which list, then share it as a spreadsheet (CSV) file.
  // Android shows at most 3 buttons in a popup, so tap outside to cancel.
  function chooseExport() {
    Alert.alert(
      "Export to spreadsheet",
      "Which list do you want? (Tap outside to cancel.)",
      [
        { text: "Products", onPress: () => runExport("products") },
        { text: "Sales", onPress: () => runExport("sales") },
        { text: "Daily summary", onPress: () => runExport("daily") },
      ],
      { cancelable: true }
    );
  }

  async function runExport(which: "products" | "sales" | "daily") {
    try {
      if (which === "products") {
        await exportProductsCsv(db);
      } else if (which === "sales") {
        await exportSalesCsv(db);
      } else {
        await exportDailySummaryCsv(db);
      }
    } catch (error) {
      Alert.alert("Couldn't export", String(error));
    }
  }

  // "Last backup" line: when, and red if it's been more than a week
  let lastText = "Never backed up on this phone";
  let lastIsOld = true;
  if (lastBackupAt !== null) {
    const days = daysAgoOf(lastBackupAt);
    if (days === 0) {
      lastText = "Today";
    } else if (days === 1) {
      lastText = "Yesterday";
    } else {
      lastText = `${days} days ago`;
    }
    lastIsOld = days > 7;
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      {/* Last backup + the one main action */}
      <Card>
        <View style={styles.lastRow}>
          <Ionicons
            name={lastIsOld ? "warning-outline" : "checkmark-circle-outline"}
            size={28}
            color={lastIsOld ? colors.red : colors.green}
          />
          <View style={styles.flex1}>
            <Text style={styles.label}>Last backup</Text>
            <Text style={[styles.lastText, lastIsOld ? styles.oldText : null]}>{lastText}</Text>
            {lastBackupAt !== null ? (
              <Text style={styles.hint}>{formatDateTime(lastBackupAt)}</Text>
            ) : null}
          </View>
        </View>
        <Text style={styles.explain}>
          Saves everything (products, sales, utang, settings, photos, QR pictures) into one file.
          Send it to Google Drive or Messenger so it's safe even if this phone breaks.
        </Text>
        <Button title="Back up now" icon="cloud-upload-outline" color="green" size="big" onPress={handleBackup} />
      </Card>

      {/* Restoring = replacing everything, so it needs the PIN */}
      <Text style={styles.group}>RESTORE</Text>
      <Card>
        <Text style={styles.explain}>
          Replace all the data in the app with a backup file. You'll see what's inside the file
          before anything changes.
        </Text>
        <Button
          title="Restore a backup"
          icon="cloud-download-outline"
          color="red"
          outline
          onPress={() => askPin(handleRestore)}
        />
        {canUndo ? (
          <Button
            title="Undo last restore"
            icon="arrow-undo-outline"
            color="grey"
            outline
            style={styles.gapTop}
            onPress={() => askPin(confirmUndo)}
          />
        ) : null}
      </Card>

      <Text style={styles.group}>SPREADSHEET</Text>
      <Card>
        <Text style={styles.explain}>
          Products, sales or a daily summary for Google Sheets / Excel. (To read, not to restore.)
        </Text>
        <Button title="Export to spreadsheet" icon="document-text-outline" outline onPress={chooseExport} />
      </Card>

      {pinModal}
    </ScrollView>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      padding: 16,
      paddingBottom: 40,
    },
    lastRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginBottom: 10,
    },
    flex1: {
      flex: 1,
    },
    label: {
      fontSize: font(13),
      color: colors.textMuted,
    },
    lastText: {
      fontSize: font(22),
      fontWeight: "bold",
      color: colors.text,
    },
    oldText: {
      color: colors.red,
    },
    hint: {
      fontSize: font(13),
      color: colors.textMuted,
    },
    explain: {
      fontSize: font(15),
      color: colors.textSoft,
      marginBottom: 12,
    },
    group: {
      fontSize: font(13),
      fontWeight: "bold",
      color: colors.textMuted,
      letterSpacing: 1,
      marginTop: 16,
      marginBottom: 6,
      marginLeft: 4,
    },
    gapTop: {
      marginTop: 8,
    },
  });
}
