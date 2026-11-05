import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import Card from "@/components/Card";
import EmptyState from "@/components/EmptyState";
import Input from "@/components/Input";
import ListRow from "@/components/ListRow";
import { usePinGate } from "@/components/PinGate";
import Sheet from "@/components/Sheet";
import SlidingSegment from "@/components/SlidingSegment";
import { deleteService, getServices, getWalletBalances, ServiceRow, setWalletBalance, WalletBalance } from "@/db";
import { sarryAlert, sarryError } from "@/dialog";
import { cardShadow, fonts, formatPeso, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/services": every GCash / Maya cash-in, cash-out and
// e-load in a period (Today / 7 days / 30 days), with what they earned and
// what they did to the drawer. Tap one to delete a mistake (owner PIN):
// after the Undo toast is gone, this is the way to fix a wrong entry, or the
// drawer count stays off.
// On top: the wallets (GCash, Maya, the load SIM) with what each has now; tap
// one to type its real balance (2026-11-05).

// The three wallets, and when each counts as low (a warning, nothing more)
const WALLETS: { id: string; low: number }[] = [
  { id: "gcash", low: 500 },
  { id: "maya", low: 500 },
  { id: "load", low: 100 },
];

export default function ServicesScreen() {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const { askPin, pinModal } = usePinGate();

  const [days, setDays] = useState(1);
  const [rows, setRows] = useState<ServiceRow[]>([]);
  const [balances, setBalances] = useState<Record<string, WalletBalance>>({});
  // The "What GCash has now" sheet: which wallet (null = closed) and the box
  const [editing, setEditing] = useState<string | null>(null);
  const [balanceText, setBalanceText] = useState("");
  const [balanceBad, setBalanceBad] = useState<{ message: string; count: number } | null>(null);

  async function load(period: number) {
    try {
      setRows(await getServices(db, period));
      setBalances(await getWalletBalances(db));
    } catch (error) {
      console.log("Couldn't load the services:", error);
    }
  }

  function walletName(id: string): string {
    return id === "gcash" ? "GCash" : id === "maya" ? "Maya" : t("services.loadWallet");
  }

  function openBalance(id: string) {
    setEditing(id);
    const now = balances[id];
    setBalanceText(now !== undefined ? String(now.balance) : "");
    setBalanceBad(null);
  }

  async function saveBalance() {
    if (editing === null) {
      return;
    }
    const value = parsePeso(balanceText);
    if (isNaN(value) || value < 0) {
      setBalanceBad((before) => ({ message: t("services.badBalance"), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    try {
      await setWalletBalance(db, editing, value);
      setEditing(null);
      await load(days);
    } catch (error) {
      sarryError(error);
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
      {/* The wallets: what each has now. Tap = type the real balance. */}
      <Text style={styles.sectionTitle}>{t("services.walletsTitle")}</Text>
      <View style={styles.wallets}>
        {WALLETS.map((wallet) => {
          const now = balances[wallet.id];
          const low = now !== undefined && now.balance < wallet.low;
          return (
            <Pressable
              key={wallet.id}
              style={styles.walletCard}
              onPress={() => openBalance(wallet.id)}
              accessibilityRole="button"
              accessibilityLabel={t("services.setBalanceTitle", { wallet: walletName(wallet.id) })}
            >
              <Text style={styles.walletName}>{walletName(wallet.id)}</Text>
              {now !== undefined ? (
                <Text style={[styles.walletAmount, low ? { color: colors.orange } : null]} numberOfLines={1} adjustsFontSizeToFit>
                  {formatPeso(now.balance)}
                </Text>
              ) : (
                <Text style={styles.walletUnset}>{t("services.walletNotSet")}</Text>
              )}
              {low ? <Text style={[styles.walletUnset, { color: colors.orange }]}>{t("services.walletLow")}</Text> : null}
            </Pressable>
          );
        })}
      </View>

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
      <Sheet
        visible={editing !== null}
        title={editing !== null ? t("services.setBalanceTitle", { wallet: walletName(editing) }) : ""}
        onClose={() => setEditing(null)}
      >
        <Text style={styles.hint}>{editing !== null ? t("services.setBalanceHint", { wallet: walletName(editing) }) : ""}</Text>
        <Input
          label={t("services.balanceNow")}
          prefix="₱"
          keyboardType="decimal-pad"
          placeholder="0.00"
          value={balanceText}
          onChangeText={(text) => {
            setBalanceText(text);
            setBalanceBad(null);
          }}
          shake={balanceBad !== null ? balanceBad.count : 0}
          error={balanceBad !== null ? balanceBad.message : null}
          autoFocus
        />
        <Button title={t("product.save")} mIcon="check" color="green" style={styles.saveBalance} onPress={saveBalance} />
      </Sheet>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    sectionTitle: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
      marginBottom: 6,
    },
    wallets: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    walletCard: {
      flex: 1,
      minHeight: 70,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    walletName: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    walletAmount: {
      marginTop: 4,
      fontSize: font(16),
      fontFamily: fonts.money,
      color: colors.text,
    },
    walletUnset: {
      marginTop: 4,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.blue,
    },
    saveBalance: {
      marginTop: 12,
    },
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
