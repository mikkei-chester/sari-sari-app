import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import Button from "@/components/Button";
import Card from "@/components/Card";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import Input from "@/components/Input";
import ListRow from "@/components/ListRow";
import { usePinGate } from "@/components/PinGate";
import Sheet from "@/components/Sheet";
import SlidingSegment from "@/components/SlidingSegment";
import Money from "@/components/Money";
import WalletBadge from "@/components/WalletBadge";
import {
  deleteService,
  getRemovedWalletNames,
  getServices,
  getServicesWithDetails,
  getWalletBalances,
  removeWallet,
  ServiceRow,
  setWalletBalance,
  WalletBalance,
} from "@/db";
import { sarryAlert, sarryError } from "@/dialog";
import { listFade } from "@/motion";
import {
  EXTRA_WALLETS,
  isCustomWallet,
  LOAD_PROVIDERS,
  MONEY_WALLETS,
  nextCustomWallet,
  walletLowAt,
  walletName,
  walletsInOrder,
} from "@/services";
import { matchesSearch } from "@/serviceDetails";
import { dayAndTime } from "@/dates";
import { cardShadow, fonts, formatPeso, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/services": every GCash / Maya cash-in, cash-out and
// e-load in a period (Today / 7 days / 30 days), with what they earned and
// what they did to the drawer. Tap one to delete a mistake (owner PIN):
// after the Undo toast is gone, this is the way to fix a wrong entry, or the
// drawer count stays off.
// On top: the wallets (GCash, Maya, the load SIM) with what each has now; tap
// one to type its real balance (2026-11-05).

export default function ServicesScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const { askPin, pinModal } = usePinGate();

  const [days, setDays] = useState(1);
  const [rows, setRows] = useState<ServiceRow[]>([]);
  // Every record with a name / number / reference / note, any date (for search)
  const [detailed, setDetailed] = useState<ServiceRow[]>([]);
  const [searchText, setSearchText] = useState("");
  const [balances, setBalances] = useState<Record<string, WalletBalance>>({});
  // Names of removed own-named wallets, for their old records
  const [removedNames, setRemovedNames] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false); // false until the balances are read (so "Not set" doesn't flash)
  const [pickingLoad, setPickingLoad] = useState(false); // the "Which load SIM?" sheet
  const [pickingWallet, setPickingWallet] = useState(false); // the "Which wallet?" sheet (GoTyme, ShopeePay...)
  // The "What GCash has now" sheet: which wallet (null = closed) and the box
  const [editing, setEditing] = useState<string | null>(null);
  const [balanceText, setBalanceText] = useState("");
  const [balanceBad, setBalanceBad] = useState<{ message: string; count: number } | null>(null);
  // The name box, only for a wallet the owner names themselves ("custom_1"...)
  const [nameText, setNameText] = useState("");
  const [nameBad, setNameBad] = useState<string | null>(null);

  async function load(period: number) {
    try {
      setRows(await getServices(db, period));
      setDetailed(await getServicesWithDetails(db));
      setBalances(await getWalletBalances(db));
      setRemovedNames(await getRemovedWalletNames(db));
      setLoaded(true);
    } catch (error) {
      console.log("Couldn't load the services:", error);
    }
  }

  function nameOf(id: string): string {
    return walletName(id, t("services.loadWallet"), balances[id]?.name ?? removedNames[id]);
  }

  // The wallets, in Sarry's own list style (2026-11-06): a Card with ListRows,
  // like every other list in the app. The wallet badge sits where a row's icon
  // would be, the balance on the right, then a chevron ("tap to change").
  //   Low     = orange amount + "Low: under ₱500" under the name
  //   Not set = a quiet grey "Not set" (no button: the row itself is the button)
  // GCash and Maya always show. A load SIM shows once its balance is set; the
  // ones not set yet hide behind ONE row, "+ Add a load SIM".
  function renderWalletRow(id: string, index: number, isLast: boolean) {
    const now = balances[id];
    const lowAt = walletLowAt(id);
    const low = now !== undefined && now.balance < lowAt;
    return (
      <Animated.View key={id} entering={listFade(index)}>
        <ListRow
          leading={<WalletBadge wallet={id} size={42} />}
          title={nameOf(id)}
          subtitle={low ? t("services.walletUnder", { amount: formatPeso(lowAt) }) : undefined}
          accessibilityLabel={
            now !== undefined
              ? `${nameOf(id)}, ${formatPeso(now.balance)}${low ? ", " + t("services.walletLow") : ""}. ${t("services.walletChange")}`
              : `${nameOf(id)}, ${t("services.walletNotSet")}. ${t("services.walletSet")}`
          }
          right={
            <View style={styles.rowRight}>
              {!loaded ? null : now !== undefined ? (
                <Money value={now.balance} size={18} color={low ? colors.orange : colors.text} countUp rememberAs={"wallet-" + id} />
              ) : (
                <Text style={styles.notSet}>{t("services.walletNotSet")}</Text>
              )}
              <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
            </View>
          }
          onPress={() => openBalance(id)}
          last={isLast}
        />
      </Animated.View>
    );
  }

  // The load SIMs the owner has set (plus the old single "Load SIM" while it has a balance)
  const shownLoad: string[] = LOAD_PROVIDERS.filter((id) => balances[id] !== undefined);
  if (balances.load !== undefined) {
    shownLoad.push("load");
  }
  // The ones not set yet: they live behind the "+ Add a load SIM" row
  const hiddenLoad: string[] = LOAD_PROVIDERS.filter((id) => balances[id] === undefined);

  // The extra e-wallets the owner has set, and the ones still hidden behind "+ Add a wallet"
  // (and the wallets named by the owner, after them: walletsInOrder puts them there)
  const setOnes = walletsInOrder(balances);
  const shownMoney: string[] = [
    ...MONEY_WALLETS,
    ...setOnes.filter((id) => (EXTRA_WALLETS as string[]).includes(id) || isCustomWallet(id)),
  ];
  const hiddenExtras: string[] = EXTRA_WALLETS.filter((id) => balances[id] === undefined);

  // Open a SIM's balance box after the picker has closed (two sheets at once fight on Android)
  function pickLoad(id: string) {
    setPickingLoad(false);
    setTimeout(() => openBalance(id), 250);
  }

  // Same for a wallet picked from "+ Add a wallet"
  function pickWallet(id: string) {
    setPickingWallet(false);
    setTimeout(() => openBalance(id), 250);
  }

  // "Other wallet": a new own-named wallet. It gets the next id (custom_1,
  // custom_2...); nothing is saved until the owner types a name and Save.
  function pickOther() {
    setPickingWallet(false);
    setTimeout(() => openBalance(nextCustomWallet(Object.keys({ ...removedNames, ...balances }))), 250);
  }

  function openBalance(id: string) {
    setEditing(id);
    const now = balances[id];
    setBalanceText(now !== undefined ? String(now.balance) : "");
    setBalanceBad(null);
    setNameText(now !== undefined && now.name !== null ? now.name : "");
    setNameBad(null);
  }

  // Remove a wallet (owner PIN, then "are you sure"). The sheet closes first:
  // a popup can't show on top of it. 250 ms = the sheet is gone by then.
  function askRemove(id: string) {
    const name = nameOf(id);
    setEditing(null);
    setTimeout(() => {
      askPin(() =>
        sarryAlert(t("services.removeTitle", { wallet: name }), t("services.removeMessage"), [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("services.removeYes"),
            style: "destructive",
            onPress: async () => {
              try {
                await removeWallet(db, id);
                await load(days);
              } catch (error) {
                sarryError(error);
              }
            },
          },
        ])
      );
    }, 250);
  }

  async function saveBalance() {
    if (editing === null) {
      return;
    }
    // An own-named wallet needs a name (trim removes spaces at the ends)
    const customName = nameText.trim();
    if (isCustomWallet(editing) && customName === "") {
      setNameBad(t("services.badName"));
      return;
    }
    const value = parsePeso(balanceText);
    if (isNaN(value) || value < 0) {
      setBalanceBad((before) => ({ message: t("services.badBalance"), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    try {
      await setWalletBalance(db, editing, value, isCustomWallet(editing) ? customName : undefined);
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

  // While something is typed in the search box, the list shows the matches from
  // ALL dates, and the wallets and totals step aside
  const searching = detailed.length > 0 && searchText.trim() !== "";
  const shownRows = searching ? detailed.filter((row) => matchesSearch(row, searchText)) : rows;

  // The lines under a row: date and earnings, then who it was, then the note
  function rowText(row: ServiceRow): string {
    const lines = [`${dayAndTime(row.at)} · ${t("services.youEarn", { amount: formatPeso(row.fee) })}`];
    const who: string[] = [];
    if (row.customerName !== null) {
      who.push(row.customerName);
    }
    if (row.customerNumber !== null) {
      who.push(row.customerNumber);
    }
    if (row.reference !== null) {
      who.push(t("services.refShort", { reference: row.reference }));
    }
    if (who.length > 0) {
      lines.push(who.join(" · "));
    }
    if (row.note !== null) {
      lines.push(row.note);
    }
    return lines.join("\n"); // "\n" = a new line
  }

  // The totals of what's shown
  let earned = 0;
  let drawer = 0;
  for (const row of rows) {
    earned = earned + row.fee;
    drawer = drawer + row.drawerChange;
  }

  function kindText(row: ServiceRow): string {
    const wallet = nameOf(row.wallet);
    const kind = row.kind === "cashin" ? t("services.cashin") : row.kind === "cashout" ? t("services.cashout") : t("services.load");
    return `${kind} · ${wallet}`;
  }

  // Delete (after the PIN): ask first, with what it changes
  function confirmDelete(row: ServiceRow) {
    sarryAlert(
      t("services.deleteTitle"),
      t("services.deleteMessage", { what: `${kindText(row)} ${formatPeso(row.amount)}`, at: dayAndTime(row.at) }),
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

  // Everything above the history. It lives inside the list (ListHeaderComponent),
  // so the WHOLE screen scrolls, not just the history at the bottom.
  const header = (
    <View style={styles.header}>
      {/* Search by name, number, reference or note. Only once there's something to find. */}
      {detailed.length > 0 ? (
        <Input
          placeholder={t("services.search")}
          accessibilityLabel={t("services.search")}
          value={searchText}
          onChangeText={setSearchText}
          autoCorrect={false}
          right={
            searchText !== "" ? (
              <Pressable
                onPress={() => setSearchText("")}
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel={t("services.clearSearch")}
              >
                <Icon name="close" size={font(20)} color={colors.textMuted} />
              </Pressable>
            ) : null
          }
        />
      ) : null}

      {searching ? (
        <Text style={styles.hint}>{t("services.searchCount", { count: shownRows.length })}</Text>
      ) : (
        <>
          {/* The wallets: what each has now. Tap = type the real balance. */}
          <Text style={styles.sectionTitle}>{t("services.walletsTitle")}</Text>
          <Card style={styles.group}>
            {shownMoney.map((id, i) => renderWalletRow(id, i, false))}
            {/* The other e-wallets wait behind one row until the owner sets their balance */}
            <ListRow
              leading={<WalletBadge wallet="custom_0" size={42} />}
              title={t("services.addWallet")}
              subtitle={t("services.addWalletSub")}
              onPress={() => setPickingWallet(true)}
              last
            />
          </Card>

          {/* Load: one balance per SIM provider; unused ones stay hidden behind one row */}
          <Text style={styles.sectionTitle}>{t("services.loadTitle")}</Text>
          <Card style={styles.group}>
            {shownLoad.map((id, i) => renderWalletRow(id, i + shownMoney.length, i === shownLoad.length - 1 && hiddenLoad.length === 0))}
            {hiddenLoad.length > 0 ? (
              <ListRow
                leading={
                  <View style={styles.addCircle}>
                    <Icon name="add" size={font(22)} color={colors.blue} />
                  </View>
                }
                title={t("services.addLoad")}
                subtitle={t("services.addLoadSub")}
                onPress={() => setPickingLoad(true)}
                last
              />
            ) : null}
          </Card>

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
        </>
      )}
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={shownRows}
        // A tap on a row works while the keyboard is still open
        keyboardShouldPersistTaps="handled"
        keyExtractor={(row) => String(row.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={header}
        // "No history yet" only once we know (never during the first read)
        ListEmptyComponent={
          !loaded ? null : searching ? (
            <EmptyState icon="search-outline" mascot="cash" title={t("services.searchEmpty")} message={t("services.searchEmptyText")} />
          ) : (
            <EmptyState icon="receipt-outline" mascot="cash" title={t("services.historyEmpty")} message={t("services.historyEmptyText")} />
          )
        }
        renderItem={({ item, index }) => (
          <Card style={styles.rowCard}>
            <ListRow
              icon="phone-portrait-outline"
              tone={item.kind === "cashout" ? "orange" : "blue"}
              title={`${kindText(item)} · ${formatPeso(item.amount)}`}
              subtitle={rowText(item)}
              right={
                <Text style={styles.rowDrawer}>
                  {item.drawerChange >= 0 ? "+" : "−"}
                  {formatPeso(Math.abs(item.drawerChange))}
                </Text>
              }
              onPress={() => askPin(() => confirmDelete(item))}
              last={index === shownRows.length - 1}
            />
          </Card>
        )}
      />
      {pinModal}
      {/* Which e-wallet to add */}
      <Sheet visible={pickingWallet} title={t("services.pickWalletTitle")} onClose={() => setPickingWallet(false)}>
        <Card style={styles.group}>
          {hiddenExtras.map((id, i) => (
            <ListRow
              key={id}
              leading={<WalletBadge wallet={id} size={42} />}
              title={nameOf(id)}
              onPress={() => pickWallet(id)}
              last={false}
            />
          ))}
          {/* Any other bank or wallet: type its name */}
          <ListRow
            leading={<WalletBadge wallet="custom_0" size={42} />}
            title={t("services.otherWallet")}
            subtitle={t("services.otherWalletSub")}
            onPress={pickOther}
            last
          />
        </Card>
      </Sheet>
      {/* Which load SIM to add */}
      <Sheet visible={pickingLoad} title={t("services.pickLoadTitle")} onClose={() => setPickingLoad(false)}>
        <Card style={styles.group}>
          {hiddenLoad.map((id, i) => (
            <ListRow
              key={id}
              leading={<WalletBadge wallet={id} size={42} />}
              title={nameOf(id)}
              onPress={() => pickLoad(id)}
              last={i === hiddenLoad.length - 1}
            />
          ))}
        </Card>
      </Sheet>
      <Sheet
        visible={editing !== null}
        title={
          editing === null
            ? ""
            : isCustomWallet(editing)
              ? balances[editing] === undefined
                ? t("services.newWalletTitle")
                : t("services.setBalanceTitle", { wallet: nameOf(editing) })
              : t("services.setBalanceTitle", { wallet: nameOf(editing) })
        }
        onClose={() => setEditing(null)}
        scroll
      >
        {/* Only for a wallet named by the owner: its name (also how to rename it) */}
        {editing !== null && isCustomWallet(editing) ? (
          <Input
            label={t("services.walletNameLabel")}
            placeholder={t("services.walletNamePlaceholder")}
            value={nameText}
            maxLength={24}
            onChangeText={(text) => {
              setNameText(text);
              setNameBad(null);
            }}
            error={nameBad}
            autoFocus={balances[editing] === undefined}
          />
        ) : (
          <Text style={styles.hint}>{editing !== null ? t("services.setBalanceHint", { wallet: nameOf(editing) }) : ""}</Text>
        )}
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
          autoFocus={editing === null || !isCustomWallet(editing) || balances[editing] !== undefined}
        />
        <Button title={t("product.save")} mIcon="check" color="green" style={styles.saveBalance} onPress={saveBalance} />
        {/* Only a wallet that's set can be removed */}
        {editing !== null && balances[editing] !== undefined ? (
          <Button
            title={t("services.remove")}
            color="red"
            outline
            style={styles.saveBalance}
            onPress={() => askRemove(editing)}
          />
        ) : null}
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
    // A group of wallet rows = one Card with no top / bottom padding (like the history rows)
    group: {
      paddingVertical: 0,
      borderRadius: radius.medium,
    },
    rowRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    notSet: {
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    addCircle: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.blueBg,
    },
    header: {
      gap: 6,
    },
    saveBalance: {
      marginTop: 12,
    },
    screen: {
      flex: 1,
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
      padding: 14,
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
