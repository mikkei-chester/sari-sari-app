import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, Text, View } from "react-native";

import Card from "@/components/Card";
import EmptyState from "@/components/EmptyState";
import ListRow from "@/components/ListRow";
import { usePinGate } from "@/components/PinGate";
import SlidingSegment from "@/components/SlidingSegment";
import { deleteService, getServices, ServiceRow } from "@/db";
import { sarryAlert, sarryError } from "@/dialog";
import { fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/services": every GCash / Maya cash-in, cash-out and
// e-load in a period (Today / 7 days / 30 days), with what they earned and
// what they did to the drawer. Tap one to delete a mistake (owner PIN):
// after the Undo toast is gone, this is the way to fix a wrong entry, or the
// drawer count stays off.
export default function ServicesScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const { askPin, pinModal } = usePinGate();

  const [days, setDays] = useState(1);
  const [rows, setRows] = useState<ServiceRow[]>([]);

  async function load(period: number) {
    try {
      setRows(await getServices(db, period));
    } catch (error) {
      console.log("Couldn't load the services:", error);
    }
  }

  useFocusEffect(
    useCallback(() => {
      load(days);
    }, [days])
  );

  // The totals of what's shown
  let earned = 0;
  let drawer = 0;
  for (const row of rows) {
    earned = earned + row.fee;
    drawer = drawer + row.drawerChange;
  }

  function kindText(row: ServiceRow): string {
    const wallet = row.wallet === "gcash" ? "GCash" : row.wallet === "maya" ? "Maya" : t("services.loadWallet");
    const kind = row.kind === "cashin" ? t("services.cashin") : row.kind === "cashout" ? t("services.cashout") : t("services.load");
    return `${kind} · ${wallet}`;
  }

  // Delete (after the PIN): ask first, with what it changes
  function confirmDelete(row: ServiceRow) {
    sarryAlert(
      t("services.deleteTitle"),
      t("services.deleteMessage", { what: `${kindText(row)} ${formatPeso(row.amount)}`, at: row.at.slice(0, 16) }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.delete"),
          style: "destructive",
          onPress: async () => {
            try {
              await deleteService(db, row.id);
              await load(days);
            } catch (error) {
              sarryError(error);
            }
          },
        },
      ]
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.segmentWrap}>
        <SlidingSegment
          options={[
            { value: 1, label: t("report.today") },
            { value: 7, label: t("report.week") },
            { value: 30, label: t("report.month") },
          ]}
          value={days}
          onChange={setDays}
          thumbColor={colors.green}
          textColor={colors.textSoft}
          textOnColor={colors.white}
          radius={999}
          minHeight={34}
        />
      </View>

      {/* What the period adds up to */}
      <Card style={styles.totals}>
        <View style={styles.totalItem}>
          <Text style={styles.totalLabel}>{t("services.historyEarned")}</Text>
          <Text style={[styles.totalValue, { color: colors.green }]}>{formatPeso(earned)}</Text>
        </View>
        <View style={styles.totalItem}>
          <Text style={styles.totalLabel}>{t("services.historyDrawer")}</Text>
          <Text style={styles.totalValue}>
            {drawer >= 0 ? "+" : "−"}
            {formatPeso(Math.abs(drawer))}
          </Text>
        </View>
      </Card>

      <Text style={styles.hint}>{t("services.historyHint")}</Text>
      <FlatList
        data={rows}
        keyExtractor={(row) => String(row.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState icon="receipt-outline" mascot="cash" title={t("services.historyEmpty")} message={t("services.historyEmptyText")} />
        }
        renderItem={({ item, index }) => (
          <Card style={styles.rowCard}>
            <ListRow
              icon="phone-portrait-outline"
              tone={item.kind === "cashout" ? "orange" : "blue"}
              title={`${kindText(item)} · ${formatPeso(item.amount)}`}
              subtitle={`${item.at.slice(0, 16)} · ${t("services.youEarn", { amount: formatPeso(item.fee) })}`}
              right={
                <Text style={styles.rowDrawer}>
                  {item.drawerChange >= 0 ? "+" : "−"}
                  {formatPeso(Math.abs(item.drawerChange))}
                </Text>
              }
              onPress={() => askPin(() => confirmDelete(item))}
              last={index === rows.length - 1}
            />
          </Card>
        )}
      />
      {pinModal}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      padding: 14,
      gap: 10,
    },
    segmentWrap: {
      flexDirection: "row",
      borderRadius: 999,
      backgroundColor: colors.greyBg,
    },
    totals: {
      flexDirection: "row",
      gap: 12,
    },
    totalItem: {
      flex: 1,
    },
    totalLabel: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    totalValue: {
      fontSize: font(20),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"],
      color: colors.text,
    },
    hint: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    list: {
      gap: 8,
      paddingBottom: 24,
    },
    rowCard: {
      paddingVertical: 0,
      borderRadius: radius.medium,
    },
    rowDrawer: {
      fontSize: font(14),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"],
      color: colors.text,
    },
  });
}
