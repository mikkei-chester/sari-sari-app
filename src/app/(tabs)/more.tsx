import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet } from "react-native";

import Card from "@/components/Card";
import Header from "@/components/Header";
import ListRow from "@/components/ListRow";
import { useStyles } from "@/useTheme";

// This file is the route "/more": settings, backup and the things used less
// often. Everyday actions (Add, Restock, Utang, Expenses, Low stock, Report)
// are on Home.
// Each row = ListRow (icon circle + title + small line + ›), grouped in Cards.
export default function MoreScreen() {
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Header title={t("more.groupApp")} />
      <Card style={styles.groupCard}>
        <ListRow
          icon="settings-outline"
          tone="grey"
          title={t("more.settings")}
          subtitle={t("more.settingsHint")}
          onPress={() => router.push("/settings")}
          last
        />
      </Card>

      <Header title={t("more.groupData")} />
      <Card style={styles.groupCard}>
        <ListRow
          icon="cloud-upload-outline"
          tone="blue"
          title={t("more.backup")}
          subtitle={t("more.backupHint")}
          onPress={() => router.push("/backup")}
          last
        />
      </Card>

      <Header title={t("more.groupRecords")} />
      <Card style={styles.groupCard}>
        <ListRow
          icon="list-outline"
          tone="green"
          title={t("more.transactions")}
          subtitle={t("more.transactionsHint")}
          onPress={() => router.push("/transactions")}
        />
        <ListRow
          icon="bulb-outline"
          tone="blue"
          title={t("more.insights")}
          subtitle={t("more.insightsHint")}
          onPress={() => router.push("/insights")}
        />
        <ListRow
          icon="wallet-outline"
          tone="orange"
          title={t("more.closings")}
          subtitle={t("more.closingsHint")}
          onPress={() => router.push("/closings")}
          last
        />
      </Card>

      <Header title={t("more.groupProducts")} />
      <Card style={styles.groupCard}>
        <ListRow
          icon="basket-outline"
          tone="green"
          title={t("more.essentials")}
          subtitle={t("more.essentialsHint")}
          onPress={() => router.push("/essentials")}
        />
        <ListRow
          icon="archive-outline"
          tone="grey"
          title={t("more.removed")}
          subtitle={t("more.removedHint")}
          onPress={() => router.push("/removed")}
          last
        />
      </Card>

      <Header title={t("more.groupHelpers")} />
      <Card style={styles.groupCard}>
        <ListRow
          icon="qr-code-outline"
          tone="blue"
          title={t("more.qr")}
          subtitle={t("more.qrHint")}
          onPress={() => router.push("/payment-qr")}
        />
        <ListRow
          icon="storefront-outline"
          tone="green"
          title={t("more.counter")}
          subtitle={t("more.counterHint")}
          onPress={() => router.push("/security")}
        />
        <ListRow
          icon="lock-closed-outline"
          tone="purple"
          title={t("more.pin")}
          subtitle={t("more.pinHint")}
          onPress={() => router.push("/security")}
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
