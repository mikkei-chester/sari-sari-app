import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { backUpDatabase, pickBackupFile, restoreDatabase } from "@/backup";
import { usePinGate } from "@/components/PinGate";
import { exportDailySummaryCsv, exportProductsCsv, exportSalesCsv } from "@/export";
import { colors } from "@/theme";

// One row of the menu: a title, a small explanation, and what tapping does
type MenuRowProps = {
  title: string;
  hint: string;
  onPress: () => void;
  color?: string; // the title's color (default: normal text)
};

function MenuRow(props: MenuRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
      onPress={props.onPress}
    >
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, props.color ? { color: props.color } : null]}>
          {props.title}
        </Text>
        <Text style={styles.rowHint}>{props.hint}</Text>
      </View>
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}

// This file is the route "/more": everything that isn't needed at the counter.
export default function MoreScreen() {
  const db = useSQLiteContext();
  // Owner PIN: askPin(action) asks for the PIN first, if one is set
  const { askPin, pinModal } = usePinGate();

  async function handleBackup() {
    try {
      await backUpDatabase(db);
    } catch (error) {
      Alert.alert("Couldn't back up", String(error));
    }
  }

  // Export: ask which list, then share it as a spreadsheet (CSV) file.
  // Android shows at most 3 buttons in a popup, so there's no Cancel button:
  // `cancelable: true` lets you close it by tapping outside instead.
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

  // Restore: pick a file → strong warning → replace everything
  async function handleRestore() {
    try {
      const uri = await pickBackupFile();
      if (uri === null) {
        return; // cancelled the file picker
      }
      confirmRestore(uri);
    } catch (error) {
      Alert.alert("Couldn't open the file", String(error));
    }
  }

  function confirmRestore(uri: string) {
    Alert.alert(
      "Replace ALL data?",
      "This REPLACES every product, sale and utang in the app with the backup " +
        "from that file. Anything added since that backup is lost. " +
        "Back up the current data first?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Back up first",
          // Make a backup, then show this same question again
          onPress: async () => {
            await handleBackup();
            confirmRestore(uri);
          },
        },
        { text: "Replace", style: "destructive", onPress: () => doRestore(uri) },
      ]
    );
  }

  async function doRestore(uri: string) {
    try {
      await restoreDatabase(db, uri);
      // The main list reloads by itself when we go back to it (useFocusEffect)
      Alert.alert("Restored", "The app now has the data from the backup.");
    } catch (error) {
      // Show just the message (e.g. "This file isn't a Sari-Sari backup...")
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert("Couldn't restore", message);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.group}>MONEY</Text>
      <MenuRow
        title="Sales report"
        hint="Sales, cash in the drawer, tubo, best-sellers"
        color={colors.green}
        onPress={() => router.push("/today")}
      />
      <MenuRow
        title="Expenses"
        hint="Kuryente, transport, plastic…"
        color={colors.darkRed}
        onPress={() => router.push("/expenses")}
      />
      <MenuRow
        title="Closing history"
        hint="Short / over for each closed day"
        color={colors.orange}
        onPress={() => router.push("/closings")}
      />

      <Text style={styles.group}>PRODUCTS</Text>
      <MenuRow
        title="Removed products"
        hint="Bring back a product you removed"
        onPress={() => router.push("/removed")}
      />

      <Text style={styles.group}>DATA</Text>
      <MenuRow
        title="Back up data"
        hint="Save everything (with photos) to Google Drive or Messenger"
        color={colors.blue}
        onPress={handleBackup}
      />
      <MenuRow
        title="Restore backup"
        hint="Replace all data with a backup file (needs the PIN)"
        color={colors.red}
        onPress={() => askPin(handleRestore)}
      />
      <MenuRow
        title="Export to spreadsheet"
        hint="Products, sales or a daily summary for Google Sheets / Excel"
        onPress={chooseExport}
      />

      <Text style={styles.group}>HELPERS</Text>
      <MenuRow
        title="Owner PIN"
        hint="Lock editing, removing, restoring and deleting"
        onPress={() => router.push("/pin")}
      />

      {pinModal}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    padding: 16,
    paddingBottom: 40,
  },
  group: {
    fontSize: 13,
    fontWeight: "bold",
    color: colors.textMuted,
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.dividerLight,
  },
  rowPressed: {
    backgroundColor: colors.greyBg,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: colors.text,
  },
  rowHint: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  arrow: {
    fontSize: 26,
    color: colors.textMuted,
    marginLeft: 8,
  },
});
