import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { backUpDatabase, pickBackupFile, restoreDatabase } from "@/backup";
import { IconName } from "@/components/Button";
import Card from "@/components/Card";
import { usePinGate } from "@/components/PinGate";
import { exportDailySummaryCsv, exportProductsCsv, exportSalesCsv } from "@/export";
import { colors } from "@/theme";

// One row of the menu: an icon in a colored circle, a title, a small
// explanation, and what tapping does
type MenuRowProps = {
  icon: IconName;
  title: string;
  hint: string;
  onPress: () => void;
  color: string; // the icon's color
  background: string; // the circle's color
  last?: boolean; // the last row in a card has no line under it
};

function MenuRow(props: MenuRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        props.last ? null : styles.rowLine,
        pressed ? styles.rowPressed : null,
      ]}
      onPress={props.onPress}
    >
      <View style={[styles.icon, { backgroundColor: props.background }]}>
        <Ionicons name={props.icon} size={20} color={props.color} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{props.title}</Text>
        <Text style={styles.rowHint}>{props.hint}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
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
      <Card style={styles.groupCard}>
        <MenuRow
          icon="stats-chart-outline"
          title="Sales report"
          hint="Sales, cash in the drawer, tubo, best-sellers"
          color={colors.green}
          background={colors.greenBg}
          onPress={() => router.push("/today")}
        />
        <MenuRow
          icon="list-outline"
          title="Transactions"
          hint="Every sale and utang payment: Cash / GCash / Maya, void a sale"
          color={colors.green}
          background={colors.greenBg}
          onPress={() => router.push("/transactions")}
        />
        <MenuRow
          icon="bulb-outline"
          title="Insights & forecast"
          hint="Next 7 days, best days, busy hours, what to order"
          color={colors.blue}
          background={colors.blueBg}
          onPress={() => router.push("/insights")}
        />
        <MenuRow
          icon="receipt-outline"
          title="Expenses"
          hint="Kuryente, transport, plastic…"
          color={colors.darkRed}
          background={colors.redBg}
          onPress={() => router.push("/expenses")}
        />
        <MenuRow
          icon="wallet-outline"
          title="Closing history"
          hint="Short / over for each closed day"
          color={colors.orange}
          background={colors.yellowBg}
          onPress={() => router.push("/closings")}
          last
        />
      </Card>

      <Text style={styles.group}>PRODUCTS</Text>
      <Card style={styles.groupCard}>
        <MenuRow
          icon="basket-outline"
          title="Essentials"
          hint="Common sari-sari products: tap one to add it"
          color={colors.green}
          background={colors.greenBg}
          onPress={() => router.push("/essentials")}
        />
        <MenuRow
          icon="archive-outline"
          title="Removed products"
          hint="Bring back a product you removed"
          color={colors.textSoft}
          background={colors.greyBg}
          onPress={() => router.push("/removed")}
          last
        />
      </Card>

      <Text style={styles.group}>DATA</Text>
      <Card style={styles.groupCard}>
        <MenuRow
          icon="cloud-upload-outline"
          title="Back up data"
          hint="Save everything (with photos) to Google Drive or Messenger"
          color={colors.blue}
          background={colors.blueBg}
          onPress={handleBackup}
        />
        <MenuRow
          icon="cloud-download-outline"
          title="Restore backup"
          hint="Replace all data with a backup file (needs the PIN)"
          color={colors.red}
          background={colors.redBg}
          onPress={() => askPin(handleRestore)}
        />
        <MenuRow
          icon="document-text-outline"
          title="Export to spreadsheet"
          hint="Products, sales or a daily summary for Google Sheets / Excel"
          color={colors.green}
          background={colors.greenBg}
          onPress={chooseExport}
          last
        />
      </Card>

      <Text style={styles.group}>HELPERS</Text>
      <Card style={styles.groupCard}>
        <MenuRow
          icon="qr-code-outline"
          title="GCash / Maya QR"
          hint="Your QR pictures, shown when a customer pays utang"
          color={colors.blue}
          background={colors.blueBg}
          onPress={() => router.push("/payment-qr")}
        />
        <MenuRow
          icon="lock-closed-outline"
          title="Owner PIN"
          hint="Lock editing, removing, restoring and deleting"
          color={colors.purple}
          background={colors.purpleBg}
          onPress={() => router.push("/pin")}
          last
        />
      </Card>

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
    marginTop: 4,
    marginBottom: 6,
    marginLeft: 4,
  },
  groupCard: {
    paddingVertical: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  rowLine: {
    borderBottomWidth: 1,
    borderBottomColor: colors.dividerLight,
  },
  rowPressed: {
    opacity: 0.6,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: colors.text,
  },
  rowHint: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
});
