import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";

import {
  autoBackupIfDue,
  AutoBackup,
  listAutoBackups,
  shareBackupFile,
  backUpDatabase,
  BackupPreview,
  deleteAllProductsSafely,
  hasUndoRestore,
  hasUndoStartFresh,
  markBackupSaved,
  pickBackupFile,
  readBackupPreview,
  restoreDatabase,
  undoLastRestore,
  undoStartFresh,
} from "@/backup";
import Icon from "@/components/Icon";
import Hourglass from "@/components/motion/loaders/Hourglass";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Input from "@/components/Input";
import Sheet from "@/components/Sheet";
import SarrySays from "@/components/SarrySays";
import { usePinGate } from "@/components/PinGate";
import { countForDeleteAll, getProductPhotoNames, getSetting, setSetting } from "@/db";
import { shrinkOldPhotos } from "@/photos";
import { daysSince, localDateText } from "@/dates";
import { exportDailySummaryCsv, exportProductsCsv, exportSalesCsv } from "@/export";
import { fonts } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert } from "@/dialog";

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
// "2026-10-22" → "Today", "Yesterday" or "Mon, Oct 20"
function autoDateText(date: string): string {
  const today = localDateText(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date === today) {
    return "Today";
  }
  if (date === localDateText(yesterday)) {
    return "Yesterday";
  }
  // new Date(year, month - 1, day): a local date (months count from 0)
  const parts = date.split("-");
  const local = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return local.toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" });
}

export default function BackupScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const { askPin, pinModal } = usePinGate();
  // UTC time text of the last backup made on this phone (null = never)
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  // Is there a safety copy from before the last restore?
  const [shrinking, setShrinking] = useState(false); // the photo shrinking takes a while
  const [canUndo, setCanUndo] = useState(false);
  const [canUndoWipe, setCanUndoWipe] = useState(false); // a Start fresh copy exists
  // The daily automatic backups: on/off, and the copies on this phone
  const [autoOn, setAutoOn] = useState(true);
  const [autoBackups, setAutoBackups] = useState<AutoBackup[]>([]);
  const [autoSkippedPhotos, setAutoSkippedPhotos] = useState(0); // photos the auto copy left out
  // Start fresh: what would go (null = sheet closed), and the word as typed
  const [wipeCounts, setWipeCounts] = useState<{ products: number; sales: number } | null>(null);
  const [wipeText, setWipeText] = useState("");
  const wipingRef = useRef(false); // a double tap deletes only once

  async function load() {
    try {
      setLastBackupAt(await getSetting(db, "last_backup_at"));
      setCanUndo(hasUndoRestore());
      setCanUndoWipe(hasUndoStartFresh());
      setAutoOn((await getSetting(db, "auto_backup")) !== "0");
      setAutoBackups(listAutoBackups());
      // How many photos the last automatic copy left out (none = 0)
      const skipped = Number(await getSetting(db, "auto_backup_photos_skipped"));
      setAutoSkippedPhotos(Number.isFinite(skipped) ? skipped : 0);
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

  // `after?` (optional) runs once the owner answered "Did it save?"
  // (Back up first, in the restore warning, shows the warning again then)
  async function handleBackup(after?: () => void) {
    try {
      await backUpDatabase(db);
      askIfSaved(after);
    } catch (error) {
      sarryAlert(t("backup.couldntBackUp"), String(error));
    }
  }

  // Android doesn't say whether the share menu was cancelled, so ask.
  // Only Yes counts as a backup: "Last backup" never says "today" when the
  // file didn't leave the phone.
  function askIfSaved(after?: () => void) {
    sarryAlert(
      t("backup.didItSaveTitle"),
      t("backup.didItSaveMessage"),
      [
        { text: t("backup.notSaved"), style: "cancel", onPress: after },
        {
          text: t("backup.yesSaved"),
          onPress: async () => {
            try {
              await markBackupSaved(db);
              await load(); // show the new "Last backup" time
            } catch (error) {
              sarryAlert(t("common.couldntSave"), String(error));
            }
            if (after !== undefined) {
              after();
            }
          },
        },
      ],
      { cancelable: false }
    );
  }

  async function toggleAuto(on: boolean) {
    setAutoOn(on);
    try {
      await setSetting(db, "auto_backup", on ? "1" : "0");
      if (on) {
        await autoBackupIfDue(db); // make today's right away
      }
      await load();
    } catch (error) {
      sarryAlert(t("common.couldntSave"), String(error));
    }
  }

  // Restore one of the automatic copies: same checks and warning as a file
  async function restoreAuto(backup: AutoBackup) {
    try {
      const preview = await readBackupPreview(backup.uri);
      confirmRestore(backup.uri, preview);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      sarryAlert(t("backup.couldntOpenBackup"), message);
    }
  }

  // Start fresh: open the sheet with what would go
  async function openWipe() {
    try {
      setWipeText("");
      setWipeCounts(await countForDeleteAll(db));
    } catch (error) {
      sarryAlert(t("backup.wipeCouldnt"), String(error));
    }
  }

  async function doWipe() {
    if (wipingRef.current) {
      return;
    }
    wipingRef.current = true;
    try {
      await deleteAllProductsSafely(db);
      setWipeCounts(null);
      await load(); // Undo shows now
      sarryAlert(t("backup.wipeDoneTitle"), t("backup.wipeDoneMessage"));
    } catch (error) {
      sarryAlert(t("backup.wipeCouldnt"), String(error));
    }
    wipingRef.current = false;
  }

  // Make big old product photos small (one time; new ones are small already)
  async function handleShrinkPhotos() {
    setShrinking(true);
    try {
      const names = await getProductPhotoNames(db);
      const result = await shrinkOldPhotos(names);
      if (result.count === 0) {
        sarryAlert(t("backup.photosTitle"), t("backup.photosAlreadySmall"));
      } else {
        const megabytes = (result.savedBytes / (1024 * 1024)).toFixed(1);
        sarryAlert(t("backup.photosTitle"), t("backup.photosShrunk", { count: result.count, mb: megabytes }));
      }
    } catch (error) {
      sarryAlert(t("backup.couldntShrink"), String(error));
    }
    setShrinking(false);
  }

  async function saveAutoTo(backup: AutoBackup) {
    try {
      await shareBackupFile(backup.uri);
      askIfSaved(); // a copy saved off the phone counts as a backup too
    } catch (error) {
      sarryAlert(t("common.couldntShare"), String(error));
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
      sarryAlert(t("backup.couldntOpenFile"), message);
    }
  }

  function confirmRestore(uri: string, preview: BackupPreview) {
    sarryAlert(
      t("backup.replaceTitle"),
      describePreview(preview) + "\n\n" + t("backup.replaceMessage"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("backup.backUpFirst"),
          // Make a backup, then show this same question again
          onPress: () => handleBackup(() => confirmRestore(uri, preview)),
        },
        { text: t("backup.replace"), style: "destructive", onPress: () => doRestore(uri) },
      ]
    );
  }

  async function doRestore(uri: string) {
    try {
      await restoreDatabase(db, uri);
      await load();
      // The other screens reload by themselves when we go back (useFocusEffect)
      sarryAlert(t("backup.restoredTitle"), t("backup.restoredMessage"));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      sarryAlert(t("backup.couldntRestore"), message);
    }
  }

  function confirmUndo() {
    sarryAlert(
      t("backup.undoTitle"),
      t("backup.undoMessage"),
      [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("backup.undoRestore"), style: "destructive", onPress: doUndo },
      ]
    );
  }

  // Undo Start fresh: its own copy, so a restore since then didn't erase it
  function confirmUndoWipe() {
    sarryAlert(t("backup.undoWipeTitle"), t("backup.undoWipeMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("backup.undoWipeButton"), style: "destructive", onPress: doUndoWipe },
    ]);
  }

  async function doUndoWipe() {
    try {
      await undoStartFresh(db);
      await load();
      sarryAlert(t("common.done"), t("backup.undoWipeDone"));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      sarryAlert(t("common.couldntUndo"), message);
    }
  }

  async function doUndo() {
    try {
      await undoLastRestore(db);
      await load();
      sarryAlert(t("common.done"), t("backup.undoneMessage"));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      sarryAlert(t("common.couldntUndo"), message);
    }
  }

  // Export: ask which list, then share it as a spreadsheet (CSV) file.
  // Android shows at most 3 buttons in a popup, so tap outside to cancel.
  function chooseExport() {
    sarryAlert(
      t("backup.exportTitle"),
      t("backup.exportMessage"),
      [
        { text: t("backup.exportProducts"), onPress: () => runExport("products") },
        { text: t("backup.exportSales"), onPress: () => runExport("sales") },
        { text: t("backup.exportDaily"), onPress: () => runExport("daily") },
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
      sarryAlert(t("backup.couldntExport"), String(error));
    }
  }

  // "Last backup" line: when, and red if it's been more than a week
  let lastText = t("backupScreen.never");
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
      {/* Sarry hugging her phone: is the store safe? */}
      <SarrySays
        pose="backup"
        text={lastBackupAt === null ? t("sarrySays.backupNever") : lastIsOld ? t("sarrySays.backupOld") : t("sarrySays.backupOk")}
      />
      {/* Last backup + the one main action */}
      <Card>
        <View style={styles.lastRow}>
          <Icon
            name={lastIsOld ? "warning" : "check-circle"}
            size={28}
            color={lastIsOld ? colors.red : colors.green}
          />
          <View style={styles.flex1}>
            <Text style={styles.label}>{t("backupScreen.last")}</Text>
            <Text style={[styles.lastText, lastIsOld ? styles.oldText : null]}>{lastText}</Text>
            {lastBackupAt !== null ? (
              <Text style={styles.hint}>{formatDateTime(lastBackupAt)}</Text>
            ) : autoBackups.length > 0 ? (
              <Text style={styles.hint}>{t("backupScreen.neverButAuto")}</Text>
            ) : null}
          </View>
        </View>
        <Text style={styles.explain}>{t("backupScreen.nowExplain")}</Text>
        <Text style={[styles.hint, styles.privacy]}>{t("backupScreen.privacyLine")}</Text>
        <Button title={t("backupScreen.now")} cartoon="backup" color="green" size="big" onPress={handleBackup} />
      </Card>

      {/* Daily automatic copies on this phone (the newest 7) */}
      <Text style={styles.group}>{t("backupScreen.groupAuto")}</Text>
      <Card>
        <View style={styles.autoRow}>
          <View style={styles.flex1}>
            <Text style={styles.autoTitle}>{t("backupScreen.auto")}</Text>
            <Text style={styles.hint}>{t("backupScreen.autoExplain")}</Text>
            {autoSkippedPhotos > 0 ? (
              <Text style={styles.hint}>{t("backupScreen.autoSkippedPhotos")}</Text>
            ) : null}
          </View>
          <Switch
            value={autoOn}
            onValueChange={toggleAuto}
            trackColor={{ false: colors.border, true: colors.green }}
            thumbColor={colors.white}
            accessibilityLabel={t("backupScreen.auto")}
          />
        </View>
        {autoBackups.map((backup, index) => (
          <View key={backup.uri} style={[styles.autoItem, index === 0 ? styles.autoItemFirst : null]}>
            <Icon name="schedule" size={20} color={colors.textSoft} />
            <Text style={styles.autoDate}>{autoDateText(backup.date)}</Text>
            <Button title={t("backupScreen.saveTo")} color="blue" outline size="small" onPress={() => saveAutoTo(backup)} />
            <Button
              title={t("backupScreen.restore")}
              color="red"
              outline
              size="small"
              onPress={() => askPin(() => restoreAuto(backup))}
            />
          </View>
        ))}
      </Card>

      {/* Restoring = replacing everything, so it needs the PIN */}
      <Text style={styles.group}>{t("backupScreen.groupRestore")}</Text>
      <Card>
        <Text style={styles.explain}>{t("backupScreen.restoreExplain")}</Text>
        <Button
          title={t("backupScreen.restoreButton")}
          mIcon="cloud-download"
          color="red"
          outline
          onPress={() => askPin(handleRestore)}
        />
        {canUndo ? (
          <Button
            title={t("backup.undoButton")}
            mIcon="undo"
            color="grey"
            outline
            style={styles.gapTop}
            onPress={() => askPin(confirmUndo)}
          />
        ) : null}
        {canUndoWipe ? (
          <Button
            title={t("backup.undoWipeButton")}
            mIcon="undo"
            color="grey"
            outline
            style={styles.gapTop}
            onPress={() => askPin(confirmUndoWipe)}
          />
        ) : null}
      </Card>

      {/* Changing phones: the 3 steps, and why uninstalling first loses the
          store (Android keeps no copy of Sarry's data: allowBackup is off) */}
      <Text style={styles.group}>{t("backupScreen.groupNewPhone")}</Text>
      <Card>
        <Text style={styles.explain}>{t("backupScreen.newPhone1")}</Text>
        <Text style={styles.explain}>{t("backupScreen.newPhone2")}</Text>
        <Text style={styles.explain}>{t("backupScreen.newPhone3")}</Text>
        <Text style={styles.warn}>{t("backupScreen.uninstallWarning")}</Text>
      </Card>

      <Text style={styles.group}>{t("backupScreen.groupPhotos")}</Text>
      <Card>
        <Text style={styles.explain}>{t("backupScreen.photosExplain")}</Text>
        <Button
          title={t("backupScreen.shrink")}
          mIcon="photo-size-select-small"
          outline
          disabled={shrinking}
          onPress={handleShrinkPhotos}
        />
        {/* The hourglass runs only while the photos are being shrunk */}
        {shrinking ? (
          <View style={styles.shrinking}>
            <Hourglass size={24} />
            <Text style={styles.hint}>{t("backupScreen.shrinking")}</Text>
          </View>
        ) : null}
      </Card>

      <Text style={styles.group}>{t("backupScreen.groupSheet")}</Text>
      <Card>
        <Text style={styles.explain}>{t("backupScreen.sheetExplain")}</Text>
        <Button title={t("backupScreen.export")} mIcon="description" outline onPress={chooseExport} />
      </Card>

      {/* The most final thing in the app: the PIN every time, then typing a word */}
      <Text style={styles.group}>{t("backup.wipeGroup")}</Text>
      <Card>
        <Text style={styles.explain}>{t("backup.wipeExplain")}</Text>
        <Button
          title={t("backup.wipeButton")}
          mIcon="delete"
          color="red"
          outline
          onPress={() => askPin(openWipe, { always: true })}
        />
      </Card>

      <Sheet visible={wipeCounts !== null} title={t("backup.wipeTitle")} onClose={() => setWipeCounts(null)}>
        {wipeCounts !== null ? (
          <View>
            <Text style={styles.wipeWarning}>
              {t("backup.wipeCounts", { products: wipeCounts.products, sales: wipeCounts.sales })}
            </Text>
            <Text style={styles.explain}>{t("backup.wipeGoes")}</Text>
            <Text style={styles.explain}>{t("backup.wipeStays")}</Text>
            <Button title={t("backup.backUpFirst")} cartoon="backup" color="blue" outline onPress={handleBackup} />
            <Input
              label={t("backup.wipeType")}
              value={wipeText}
              onChangeText={setWipeText}
              autoCapitalize="characters"
              autoCorrect={false}
              containerStyle={styles.gapTop}
            />
            <Button
              title={t("backup.wipeConfirm")}
              mIcon="delete"
              color="red"
              disabled={wipeText.trim().toUpperCase() !== t("backup.wipeWord")}
              style={styles.gapTop}
              onPress={doWipe}
            />
          </View>
        ) : null}
      </Sheet>

      {pinModal}
    </ScrollView>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    shrinking: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginTop: 10,
    },
    wipeWarning: {
      marginBottom: 8,
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.red,
    },
    autoRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    autoTitle: {
      fontSize: font(16),
      fontFamily: fonts.label,
      color: colors.text,
      marginBottom: 2,
    },
    autoItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingTop: 10,
      marginTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
    },
    autoItemFirst: {
      marginTop: 14,
    },
    autoDate: {
      flex: 1,
      fontSize: font(15),
      color: colors.text,
    },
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
      fontFamily: fonts.title,
      color: colors.text,
    },
    oldText: {
      color: colors.red,
    },
    hint: {
      fontSize: font(13),
      color: colors.textMuted,
    },
    // The gap to the Back up now button
    privacy: {
      marginBottom: 12,
    },
    explain: {
      fontSize: font(15),
      color: colors.textSoft,
      marginBottom: 12,
    },
    // "Uninstalling deletes the whole store": red so it isn't skimmed past
    warn: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.red,
    },
    group: {
      fontSize: font(13),
      fontFamily: fonts.label,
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
