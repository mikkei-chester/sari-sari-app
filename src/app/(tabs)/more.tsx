import { router } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";

import Card from "@/components/Card";
import Header from "@/components/Header";
import ListRow from "@/components/ListRow";
import { useStyles } from "@/useTheme";

// This file is the route "/more": everything that isn't needed at the counter.
// Each row = ListRow (icon circle + title + small line + ›), grouped in Cards.
export default function MoreScreen() {
  const styles = useStyles(makeStyles);

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Header title="App" />
      <Card style={styles.groupCard}>
        <ListRow
          icon="settings-outline"
          tone="grey"
          title="Settings"
          subtitle="Theme (light / dark), text size"
          onPress={() => router.push("/settings")}
          last
        />
      </Card>

      <Header title="Money" />
      <Card style={styles.groupCard}>
        <ListRow
          icon="stats-chart-outline"
          tone="green"
          title="Sales report"
          subtitle="Sales, cash in the drawer, tubo, best-sellers"
          onPress={() => router.push("/today")}
        />
        <ListRow
          icon="list-outline"
          tone="green"
          title="Transactions"
          subtitle="Every sale and utang payment: Cash / GCash / Maya, void a sale"
          onPress={() => router.push("/transactions")}
        />
        <ListRow
          icon="bulb-outline"
          tone="blue"
          title="Insights & forecast"
          subtitle="Next 7 days, best days, busy hours, what to order"
          onPress={() => router.push("/insights")}
        />
        <ListRow
          icon="receipt-outline"
          tone="red"
          title="Expenses"
          subtitle="Kuryente, transport, plastic…"
          onPress={() => router.push("/expenses")}
        />
        <ListRow
          icon="wallet-outline"
          tone="orange"
          title="Closing history"
          subtitle="Short / over for each closed day"
          onPress={() => router.push("/closings")}
          last
        />
      </Card>

      <Header title="Products" />
      <Card style={styles.groupCard}>
        <ListRow
          icon="basket-outline"
          tone="green"
          title="Essentials"
          subtitle="Common sari-sari products: tap one to add it"
          onPress={() => router.push("/essentials")}
        />
        <ListRow
          icon="archive-outline"
          tone="grey"
          title="Removed products"
          subtitle="Bring back a product you removed"
          onPress={() => router.push("/removed")}
          last
        />
      </Card>

      <Header title="Data" />
      <Card style={styles.groupCard}>
        <ListRow
          icon="cloud-upload-outline"
          tone="blue"
          title="Backup & restore"
          subtitle="Save everything to a file, restore it, export to a spreadsheet"
          onPress={() => router.push("/backup")}
          last
        />
      </Card>

      <Header title="Helpers" />
      <Card style={styles.groupCard}>
        <ListRow
          icon="qr-code-outline"
          tone="blue"
          title="GCash / Maya QR"
          subtitle="Your QR pictures, shown when a customer pays utang"
          onPress={() => router.push("/payment-qr")}
        />
        <ListRow
          icon="lock-closed-outline"
          tone="purple"
          title="Owner PIN"
          subtitle="Lock editing, removing, restoring and deleting"
          onPress={() => router.push("/pin")}
          last
        />
      </Card>
    </ScrollView>
  );
}

// No theme values needed here (the components color themselves),
// but the same pattern as every other screen
function makeStyles() {
  return StyleSheet.create({
    screen: {
      padding: 16,
      paddingBottom: 40,
    },
    groupCard: {
      paddingVertical: 4,
    },
  });
}
