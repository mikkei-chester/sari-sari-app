import { router, useFocusEffect, useScrollToTop } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Linking, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { listFade } from "@/motion";
import { useRemembered } from "@/peek";

import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import Gradient from "@/components/Gradient";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import Input from "@/components/Input";
import Mascot from "@/components/Mascot";
import Money from "@/components/Money";
import PressableScale from "@/components/PressableScale";
import ProgressBar from "@/components/ProgressBar";
import { SarrySweeping, usePullRefresh } from "@/components/PullRefresh";
import Sheet from "@/components/Sheet";
import SwipeRow from "@/components/SwipeRow";
import ScreenTip, { useTipShowing } from "@/components/ScreenTip";
import { addCustomer, CustomerWithBalance, getCustomersWithBalance } from "@/db";
import { cardShadow, Colors, fonts, formatPeso, radius, tabBarClearance } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { showUtangPrivacyOnce } from "@/utangPrivacy";
import { promiseDateLabel, promiseStatus } from "@/promise";
import { daysOld, OLD_UTANG_DAYS, payerBadge, shortDate, smsLink } from "@/utang";
import { sarryAlert, sarryError } from "@/dialog";

// Every customer gets their own avatar color, picked from their name
function avatarColors(colors: Colors, name: string): { background: string; color: string } {
  const pairs = [
    { background: colors.purpleBg, color: colors.purple },
    { background: colors.blueBg, color: colors.blue },
    { background: colors.greenBg, color: colors.green },
    { background: colors.yellowBg, color: colors.orange },
    { background: colors.redBg, color: colors.red },
  ];
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum = sum + name.charCodeAt(i);
  }
  return pairs[sum % pairs.length];
}

// "Aling Nena" → "AN", "Boy" → "B"
function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
  }
  return name.charAt(0).toUpperCase();
}

type Filter = "all" | "overdue" | "paid";

// This file is the route "/customers" (the Utang tab), laid out like the
// Stitch "Utang Ledger": a purple card with the total and an overdue strip,
// filter chips, and one compact row per person (colored avatar, since when,
// a bar of how much is already paid, a 💬 reminder button).
export default function CustomersScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // Tap the Utang tab again while on it = scroll back to the top
  const listRef = useRef<FlatList<CustomerWithBalance>>(null);
  useScrollToTop(listRef);
  // The customers as last seen (null = first open since the app started,
  // still reading), so the tab never draws "No customers yet" or ₱0 first
  const memory = useRemembered<CustomerWithBalance[]>("customers");
  const customers = memory.data ?? []; // ?? = "if null, use this instead"
  const loaded = memory.data !== null;
  const [search, setSearch] = useState("");
  // true = reading the database failed: show "Couldn't load · Try again"
  // instead of "No customers yet" (which would look like the utang is gone)
  const [loadFailed, setLoadFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  // Sarry's first-time tip already says how reminders work, so the grey
  // hint at the bottom waits until the tip is gone (true = tip on show)
  const tipShowing = useTipShowing("utang");
  // The "New customer" sheet
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  // No name typed: the box shakes and says why (no popup)
  const [nameBad, setNameBad] = useState<{ message: string; count: number } | null>(null);

  async function loadCustomers() {
    try {
      memory.remember(await getCustomersWithBalance(db));
      setLoadFailed(false);
    } catch (error) {
      console.log("Couldn't load customers:", error);
      setLoadFailed(true);
    }
  }

  // Reload every time this screen comes into view
  // Pull the list down = load it again (Sarry sweeps meanwhile)
  const pull = usePullRefresh(loadCustomers);

  // Also read once when the tab is first made. Home makes this tab early, in
  // the background (router.prefetch), before anyone taps it; a tab made
  // that way isn't "in view", so useFocusEffect waits. With this, the tab is
  // already full when it's opened, instead of drawing blank first.
  useEffect(() => {
    loadCustomers();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCustomers();
    }, [])
  );

  async function handleAdd() {
    const cleanName = newName.trim();
    if (cleanName === "") {
      setNameBad((before) => ({ message: t("utang.missingNameMessage"), count: before === null ? 1 : before.count + 1 }));
      return;
    }
    try {
      await addCustomer(db, cleanName);
      setNewName("");
      setAddOpen(false);
      await loadCustomers();
      await showUtangPrivacyOnce(db); // the first customer only
    } catch (error) {
      // Show just the message ("... is already on the list.")
      const message = error instanceof Error ? error.message : String(error);
      sarryAlert(t("utang.couldntAdd"), message);
    }
  }

  // 💬: a polite reminder. With a saved phone number → straight to SMS;
  // without → the phone's share menu (SMS, Messenger…)
  async function remind(customer: CustomerWithBalance) {
    const message = t("utang.remindMessage", { name: customer.name, amount: formatPeso(customer.balance) });
    try {
      if (customer.phone !== null && customer.phone !== "") {
        await Linking.openURL(smsLink(customer.phone, message));
      } else {
        await Share.share({ message: message });
      }
    } catch (error) {
      sarryError(error);
    }
  }

  // "today" / "yesterday" / "5 days", in the chosen language
  function daysWords(days: number): string {
    if (days <= 0) {
      return t("common.today");
    }
    if (days === 1) {
      return t("common.yesterday");
    }
    return t("common.daysCount", { count: days });
  }

  function isOverdue(customer: CustomerWithBalance): boolean {
    return customer.balance > 0 && customer.unpaidSince !== null && daysOld(customer.unpaidSince) > OLD_UTANG_DAYS;
  }

  // The totals for the purple card and the chips
  let totalOutside = 0;
  let peopleOwing = 0;
  let overdueCount = 0;
  let overdueTotal = 0;
  let paidUpCount = 0;
  for (const customer of customers) {
    if (customer.balance > 0) {
      totalOutside = totalOutside + customer.balance;
      peopleOwing = peopleOwing + 1;
      if (isOverdue(customer)) {
        overdueCount = overdueCount + 1;
        overdueTotal = overdueTotal + customer.balance;
      }
    } else {
      paidUpCount = paidUpCount + 1;
    }
  }

  // Search, then the chip, then biggest utang first (people who owe nothing
  // at the bottom, A to Z). [...] makes a copy: sort() changes its list.
  const searchText = search.trim().toLowerCase();
  const shown = [...customers]
    .filter((customer) => customer.name.toLowerCase().includes(searchText))
    .filter((customer) => {
      if (filter === "overdue") return isOverdue(customer);
      if (filter === "paid") return customer.balance <= 0;
      return true;
    })
    .sort((a, b) => {
      if (b.balance !== a.balance) {
        return b.balance - a.balance;
      }
      return a.name.localeCompare(b.name);
    });

  function chip(key: Filter, label: string, tone: "purple" | "red" | "green", empty: boolean = false) {
    const active = filter === key;
    const strong = tone === "red" ? colors.red : tone === "green" ? colors.green : colors.purple;
    const pale = tone === "red" ? colors.redBg : tone === "green" ? colors.greenBg : colors.purpleBg;
    // A chip with nobody in it (Overdue 0) goes quiet grey, so red only
    // shows up when something is really overdue. Still tappable.
    const quiet = empty && !active;
    return (
      <Pressable
        key={key}
        style={[styles.chip, { backgroundColor: active ? strong : quiet ? colors.greyBg : pale }]}
        onPress={() => setFilter(key)}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
      >
        <Text style={[styles.chipText, { color: active ? colors.white : quiet ? colors.textMuted : strong }]}>{label}</Text>
      </Pressable>
    );
  }

  const header = (
    <View>
      <SarrySweeping visible={pull.refreshing} />
      {/* Sarry's tip, the first time only. Inside the list, so it scrolls
          away with the page (above the list it stayed put and covered it).
          Not while the list is empty: the empty card has its own Sarry (two
          stacked Sarrys, live QA 2026-12-12) */}
      {customers.length > 0 ? <ScreenTip id="utang" /> : null}
      {/* The purple card: total outside, how many owe, the overdue strip */}
      <Gradient tone="purple" style={styles.totalCard}>
        <View style={styles.circle} pointerEvents="none" />
        <Text style={styles.totalLabel}>{t("utang.outside")}</Text>
        <Money value={totalOutside} size={30} color={colors.white} countUp smallCents />
        <View style={styles.totalSubRow}>
          <Icon name="groups" size={font(16)} color={colors.white} />
          <Text style={styles.totalSub}>
            {peopleOwing === 1 ? t("utang.peopleOweOne") : t("utang.peopleOweMany", { count: peopleOwing })}
          </Text>
        </View>
        {overdueCount > 0 ? (
          <Pressable style={styles.overdueStrip} onPress={() => setFilter("overdue")} accessibilityRole="button">
            <Mascot pose="worried" size={40} />
            <View style={styles.flex1}>
              <Text style={styles.overdueTitle}>
                {t("utang.overdueStrip", { count: overdueCount, amount: formatPeso(overdueTotal) })}
              </Text>
              <Text style={styles.overdueSub}>{t("utang.overdueSub", { days: OLD_UTANG_DAYS })}</Text>
            </View>
            <Icon name="chevron-right" size={font(20)} color={colors.white} />
          </Pressable>
        ) : null}
      </Gradient>

      {/* Search + New customer side by side */}
      <View style={styles.toolsRow}>
        <View style={styles.searchBar}>
          <Icon name="search" size={font(18)} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={t("utang.searchPlaceholder")}
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            accessibilityLabel={t("utang.searchPlaceholder")}
          />
          {/* × clears the search in one tap */}
          {search !== "" ? (
            <Pressable onPress={() => setSearch("")} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("home.clearSearch")}>
              <Icon name="cancel" size={font(20)} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
        {/* (No "New customer" button here any more (Mikkei). To add someone:
            search their name → "Add … as a customer" under the results) */}
      </View>

      {/* The filter chips only once there's someone to filter
          (with nobody yet, "Overdue (0)" and "Paid up (0)" were just noise) */}
      {customers.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {chip("all", t("utang.filterAll", { count: customers.length }), "purple")}
          {chip("overdue", t("utang.filterOverdue", { count: overdueCount }), "red", overdueCount === 0)}
          {chip("paid", t("utang.filterPaid", { count: paidUpCount }), "green", paidUpCount === 0)}
        </ScrollView>
      ) : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList
        ref={listRef}
        data={shown}
        keyExtractor={(item) => item.id.toString()}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        // Nothing until the first read is done (a moment, first open only),
        // then the purple card rises in and the rows follow (stack in)
        ListHeaderComponent={loaded || loadFailed ? <View>{header}</View> : null}
        refreshControl={pull.control}
        ListFooterComponent={
          peopleOwing > 0 && tipShowing === false ? (
            <View style={styles.hintRow}>
              <SarryIcon name="remind" size={font(20)} />
              <Text style={styles.hintText}>{t("utang.remindHint")}</Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          !loaded && !loadFailed ? null : loadFailed && customers.length === 0 ? (
            <EmptyState
              icon="alert-circle-outline"
              title={t("empty.loadFailedTitle")}
              message={t("empty.loadFailedMessage")}
              actionLabel={t("empty.tryAgain")}
              onAction={loadCustomers}
            />
          ) : customers.length === 0 ? (
            <EmptyState
              mascot="listahan"
              icon="people-outline"
              title={t("utang.noCustomers")}
              message={t("utang.noCustomersMessage")}
              actionLabel={t("utang.addFirstCustomer")}
              actionColor="purple"
              actionIcon="person-add"
              onAction={() => {
                setNewName(search.trim()); // a name typed in the search comes along
                setAddOpen(true);
              }}
            />
          ) : search.trim() !== "" ? (
            // Searched a name that isn't there: add them, name filled in
            <EmptyState
              icon="search-outline"
              title={t("utang.nobodyFound")}
              actionColor="purple"
              actionIcon="person-add"
              actionLabel={t("utang.addAsCustomer", { name: search.trim() })}
              onAction={() => {
                setNewName(search.trim());
                setAddOpen(true);
              }}
            />
          ) : (
            <EmptyState icon="search-outline" title={t("utang.nobodyFound")} />
          )
        }
        renderItem={({ item, index }) => {
          const owes = item.balance > 0;
          const overdue = isOverdue(item);
          const days = item.unpaidSince !== null ? daysOld(item.unpaidSince) : 0;
          const avatar = avatarColors(colors, item.name);
          const paidShare = item.taken > 0 ? item.paid / item.taken : 1;

          return (
            // Fade in one after another; the press-shrink is on the row inside
            <Animated.View entering={listFade(index + 1)}>
              {/* Swipe right = quick Bayad, left = 💬 reminder (only when they owe) */}
              <SwipeRow
                left={
                  owes
                    ? {
                        icon: "payments",
                        label: t("swipe.bayad"),
                        tone: "green",
                        onPress: () => router.push({ pathname: "/customer/[id]", params: { id: item.id, bayad: "1" } }),
                      }
                    : undefined
                }
                right={owes ? { icon: "chat", label: t("swipe.remind"), tone: "purple", onPress: () => remind(item) } : undefined}
              >
                <PressableScale
                  style={[styles.row, overdue ? styles.rowOverdue : null]}
                  onPress={() => router.push({ pathname: "/customer/[id]", params: { id: item.id } })}
                  // Hold = quick Bayad: their screen opens with the payment sheet ready
                  onLongPress={
                    owes ? () => router.push({ pathname: "/customer/[id]", params: { id: item.id, bayad: "1" } }) : undefined
                  }
                  accessibilityLabel={
                    owes
                      ? t("utang.owesLabel", { name: item.name, amount: formatPeso(item.balance) })
                      : t("utang.paidLabel", { name: item.name })
                  }
                >
                  {/* A red bar on the left of overdue people (Stitch) */}
                  {overdue ? <View style={styles.overdueBar} /> : null}
                  <View style={[styles.avatar, { backgroundColor: avatar.background }]}>
                    <Text style={[styles.avatarText, { color: avatar.color }]}>{initials(item.name)}</Text>
                  </View>

                  <View style={styles.flex1}>
                    <View style={styles.nameRow}>
                      <Text style={[styles.name, styles.flex1]} numberOfLines={1}>
                        {item.name}
                      </Text>
                      {/* How they pay (owner only): Good payer / Slow / Promise missed */}
                      <PayerPill customer={item} />
                      {owes ? (
                        <Text style={styles.amount}>{formatPeso(item.balance)}</Text>
                      ) : (
                        <View style={styles.paidPill}>
                          <Icon name="check" size={font(12)} color={colors.green} />
                          {/* Below 0: they paid extra, so it says how much */}
                          <Text style={styles.paidPillText}>
                            {item.balance < 0 ? t("utang.creditShort", { amount: formatPeso(-item.balance) }) : t("utang.paid")}
                          </Text>
                        </View>
                      )}
                    </View>
                    {owes && item.unpaidSince !== null ? (
                      <Text style={[styles.since, overdue ? styles.sinceOverdue : null]} numberOfLines={1}>
                        {overdue ? `${t("utang.overdueLabel")} · ` : ""}
                        {/* today / yesterday: "since yesterday" (a date would repeat it) */}
                        {days <= 1
                          ? t("utang.owingSinceRecent", { days: daysWords(days) })
                          : t("utang.owingSince", { date: shortDate(item.unpaidSince), days: daysWords(days) })}
                      </Text>
                    ) : null}
                    {/* Promise to pay: "Promised Fri, Oct 25" (red when missed) */}
                    {owes && item.promiseDate !== null ? (
                      <Text
                        style={[
                          styles.since,
                          promiseStatus(item.promiseDate) === "missed" ? styles.sinceOverdue : styles.promiseText,
                        ]}
                        numberOfLines={1}
                      >
                        {promiseStatus(item.promiseDate) === "missed"
                          ? t("promise.missed", { date: promiseDateLabel(item.promiseDate) })
                          : promiseStatus(item.promiseDate) === "today"
                            ? t("promise.today")
                            : t("promise.on", { date: promiseDateLabel(item.promiseDate) })}
                      </Text>
                    ) : null}
                    {/* How much of everything they took is already paid */}
                    {owes ? (
                      <View style={styles.progressRow}>
                        <View style={styles.flex1}>
                          <ProgressBar
                            value={paidShare}
                            color={overdue ? colors.red : colors.green}
                            track={colors.greyBg}
                            height={5}
                          />
                        </View>
                        <Text style={styles.percent}>
                          {t("utang.paidPercent", { percent: Math.round(paidShare * 100) })}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {owes ? (
                    <Pressable
                      style={styles.remindButton}
                      onPress={() => remind(item)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`${t("utang.remind")}: ${item.name}`}
                    >
                      <SarryIcon name="remind" size={font(22)} />
                    </Pressable>
                  ) : null}
                </PressableScale>
              </SwipeRow>
            </Animated.View>
          );
        }}
      />

      {/* New customer: a sheet that slides up */}
      <Sheet visible={addOpen} title={t("utang.newCustomer")} onClose={() => setAddOpen(false)}>
        <Input
          label={t("utang.name")}
          placeholder={t("utang.namePlaceholder")}
          value={newName}
          onChangeText={(text) => {
            setNewName(text);
            setNameBad(null);
          }}
          shake={nameBad !== null ? nameBad.count : 0}
          error={nameBad !== null ? nameBad.message : null}
          autoFocus
          autoCapitalize="words" // "aling nena" → "Aling Nena"
          // The keyboard's Enter/Done key also saves
          onSubmitEditing={handleAdd}
          returnKeyType="done"
          containerStyle={styles.sheetInput}
        />
        <Button title={t("utang.addCustomer")} mIcon="person-add" color="purple" size="big" onPress={handleAdd} />
      </Sheet>
    </View>
  );
}

// A small label about how someone pays (see payerBadge in src/utang.ts)
function PayerPill(props: { customer: CustomerWithBalance }) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const badge = payerBadge(props.customer);
  if (badge === null) {
    return null;
  }
  const look = {
    good: { text: t("utang.badgeGood"), color: colors.green, background: colors.greenBg },
    slow: { text: t("utang.badgeSlow"), color: colors.orange, background: colors.yellowBg },
    missed: { text: t("utang.badgeMissed"), color: colors.red, background: colors.redBg },
  }[badge];
  return (
    <Text style={[styles.payerPill, { color: look.color, backgroundColor: look.background }]} numberOfLines={1}>
      {look.text}
    </Text>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    promiseText: {
      color: colors.purple,
    },
    screen: {
      flex: 1,
    },
    content: {
      padding: 14,
      paddingBottom: tabBarClearance, // room above the raised Scan button
    },
    flex1: {
      flex: 1,
    },
    pressed: {
      opacity: 0.75,
    },

    // Purple card
    totalCard: {
      padding: 16,
      borderRadius: radius.large + 2,
      marginBottom: 12,
      overflow: "hidden",
    },
    circle: {
      position: "absolute",
      width: 200,
      height: 200,
      borderRadius: 100,
      top: -80,
      right: -60,
      backgroundColor: "rgba(255, 255, 255, 0.08)",
    },
    totalLabel: {
      fontSize: font(12),
      fontFamily: fonts.label,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: colors.white,
      opacity: 0.85,
      marginBottom: 2,
    },
    totalSubRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 4,
    },
    totalSub: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.white,
      opacity: 0.9,
    },
    overdueStrip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginTop: 12,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      backgroundColor: "rgba(0, 0, 0, 0.2)",
    },
    overdueTitle: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.white,
    },
    overdueSub: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.white,
      opacity: 0.8,
    },

    // Search (adding a customer starts here too)
    toolsRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 10,
    },
    searchBar: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minHeight: 42, // grows with Large / Extra large text
      paddingHorizontal: 12,
      borderRadius: radius.medium,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    searchInput: {
      flex: 1,
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.text,
    },
    // Chips
    chipRow: {
      gap: 6,
      paddingBottom: 12,
    },
    chip: {
      minHeight: 30, // grows with Large / Extra large text
      paddingHorizontal: 12,
      justifyContent: "center",
      borderRadius: 999,
    },
    chipText: {
      fontSize: font(12),
      fontFamily: fonts.label,
    },

    // One person
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 10,
      paddingHorizontal: 12,
      marginBottom: 8,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      overflow: "hidden", // the red bar follows the rounded corner
      ...cardShadow, // a soft shadow instead of a border
    },
    rowOverdue: {
      borderColor: colors.redBg,
    },
    overdueBar: {
      position: "absolute",
      left: 0,
      top: 0,
      bottom: 0,
      width: 4,
      backgroundColor: colors.red,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: {
      fontSize: font(14),
      fontFamily: fonts.title,
    },
    nameRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    payerPill: {
      fontSize: font(10),
      fontFamily: fonts.label,
      paddingVertical: 2,
      paddingHorizontal: 7,
      borderRadius: 999,
      overflow: "hidden",
    },
    name: {
      fontSize: font(14),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    amount: {
      fontSize: font(15),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.purple,
    },
    paidPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: colors.greenBg,
    },
    paidPillText: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.green,
    },
    since: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginTop: 1,
    },
    sinceOverdue: {
      color: colors.red,
      fontFamily: fonts.label,
    },
    progressRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 6,
    },
    percent: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    remindButton: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.purpleBg,
      alignItems: "center",
      justifyContent: "center",
    },
    hintRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 6,
      paddingHorizontal: 4,
    },
    hintText: {
      flex: 1,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
    },
    sheetInput: {
      marginBottom: 14,
    },
  });
}
