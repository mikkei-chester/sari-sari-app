import { Href, router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import Icon from "@/components/Icon";
import Input from "@/components/Input";
import Shake from "@/components/Shake";
import Sheet from "@/components/Sheet";
import SlidingSegment from "@/components/SlidingSegment";
import WalletBadge from "@/components/WalletBadge";
import AmountChips from "@/components/AmountChips";
import {
  addService,
  getServicesWithDetails,
  getSetting,
  getWalletBalances,
  ServiceRow,
  setSetting,
  setWalletBalance,
  WalletBalance,
} from "@/db";
import { saleDone } from "@/feedback";
import {
  DEFAULT_FEE_PER_500,
  FEE_RANGES_KEY,
  FEE_RULE_KEY,
  FeeRange,
  feeFor,
  readFeeRanges,
  EXTRA_WALLETS,
  isCustomWallet,
  isLoadWallet,
  LOAD_MARKUP_KEY,
  LOAD_PROVIDERS,
  LOAD_WALLET_KEY,
  MONEY_WALLETS,
  moneyMoves,
  WALLET_ORDER,
  walletLowAt,
  walletName,
  walletsInOrder,
  ServiceKind,
  ServiceWallet,
} from "@/services";
import { findSameReference, NO_DETAILS, ServiceDetails } from "@/serviceDetails";
import { dayAndTime } from "@/dates";
import { fonts, formatPeso, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// What the sheet can open with already filled in (the GCash helper: a
// notification said "You have received ₱500" → Cash-out, GCash, ₱500)
export type ServicePrefill = { kind: ServiceKind; wallet: ServiceWallet; amount: number };

type ServiceSheetProps = {
  // Home calls openRef.current() to open it (like the More sheet), or
  // openRef.current(prefill) to open it filled in
  openRef: { current: ((prefill?: ServicePrefill) => void) | null };
  // After saving: the new service's id and a "Cash-in ₱500 · fee ₱10" line,
  // so Home can reload the drawer and offer UNDO
  onSaved: (serviceId: number, message: string) => void;
};

// "GCash & load": record a cash-in, cash-out or e-load in a few taps.
// Type the amount, the fee fills in from the rule (₱10 per ₱500), pick the
// wallet, Save. It shows what happens to the drawer and the wallet first.
// It holds its own state (like MoreOpsSheet on Home), so typing here doesn't
// redraw all of Home.
export default function ServiceSheet(props: ServiceSheetProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();

  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ServiceKind>("cashin");
  const [wallet, setWallet] = useState<ServiceWallet>("gcash");
  const [amountText, setAmountText] = useState("");
  const [feeText, setFeeText] = useState("");
  // true once the fee was typed by hand: then typing the amount doesn't change it
  const [feeTouched, setFeeTouched] = useState(false);
  // The fee rule (₱ per ₱500) and the last load markup, from settings
  const [feePer500, setFeePer500] = useState(DEFAULT_FEE_PER_500);
  // Own fees for small amounts, e.g. up to ₱250 = ₱5 (empty = only the rule)
  const [feeRanges, setFeeRanges] = useState<FeeRange[]>([]);
  const [loadMarkup, setLoadMarkup] = useState(0);
  // "Change" under the fee: the rule's box is open
  const [ruleOpen, setRuleOpen] = useState(false);
  const [ruleText, setRuleText] = useState("");
  // The ranges while they're being typed (text, not numbers yet)
  const [rangeTexts, setRangeTexts] = useState<{ upTo: string; fee: string }[]>([]);
  const [ruleBad, setRuleBad] = useState(false);
  const savingRef = useRef(false); // a double tap saves once
  // "✓ Saved" on the button for a moment before the sheet closes
  const [showSaved, setShowSaved] = useState(false);
  // A wrong amount: the box shakes (the number changes = one shake)
  const [amountShake, setAmountShake] = useState(0);
  const [feeShake, setFeeShake] = useState(0);
  // What each wallet has now (only the ones the owner has set)
  const [balances, setBalances] = useState<Record<string, WalletBalance>>({});
  // "What GCash has now": the box shows when the wallet was never set, or
  // after "GCash has more? Update the balance"
  const [balanceEditing, setBalanceEditing] = useState(false);
  const [balanceText, setBalanceText] = useState("");
  const [balanceShake, setBalanceShake] = useState(0);
  const [balanceError, setBalanceError] = useState<string | null>(null);
  // Where load comes from: GCash / Maya / the load SIM (the last one used)
  const [loadWallet, setLoadWallet] = useState<ServiceWallet>("gcash");
  // Name, number, reference, note (cash-in / cash-out only). Hidden behind one
  // line, so a quick cash-in stays as short as before.
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [details, setDetails] = useState<ServiceDetails>(NO_DETAILS);
  // Old records with details, to warn when a reference is used twice
  const [pastRecords, setPastRecords] = useState<ServiceRow[]>([]);

  // Open: start clean (Cash-in, GCash), or filled in from a notification.
  // The fee fills in from the rule as if the amount had been typed.
  useEffect(() => {
    props.openRef.current = (prefill?: ServicePrefill) => {
      setKind(prefill !== undefined ? prefill.kind : "cashin");
      setWallet(prefill !== undefined ? prefill.wallet : "gcash");
      setAmountText(prefill !== undefined ? String(prefill.amount) : "");
      setFeeText(prefill !== undefined ? autoFeeRef.current(prefill.kind, prefill.amount) : "");
      setFeeTouched(false);
      setRuleOpen(false);
      setBalanceEditing(false);
      setBalanceText("");
      setBalanceError(null);
      setDetailsOpen(false);
      setDetails(NO_DETAILS);
      setOpen(true);
      // Fresh balances each time (sales and bayad move them too)
      getWalletBalances(db)
        .then(setBalances)
        .catch((error) => console.log("Couldn't load the wallet balances:", error));
    };
  }, []);

  useEffect(() => {
    async function loadRules() {
      try {
        const rule = await getSetting(db, FEE_RULE_KEY);
        setFeeRanges(readFeeRanges(await getSetting(db, FEE_RANGES_KEY)));
        const markup = await getSetting(db, LOAD_MARKUP_KEY);
        const savedLoadWallet = await getSetting(db, LOAD_WALLET_KEY);
        if (savedLoadWallet !== null && ((WALLET_ORDER as string[]).includes(savedLoadWallet) || isCustomWallet(savedLoadWallet))) {
          setLoadWallet(savedLoadWallet as ServiceWallet);
        }
        if (rule !== null && !isNaN(parsePeso(rule))) {
          setFeePer500(parsePeso(rule));
        }
        if (markup !== null && !isNaN(parsePeso(markup))) {
          setLoadMarkup(parsePeso(markup));
        }
      } catch (error) {
        console.log("Couldn't load the fee rule:", error);
      }
    }
    loadRules();
  }, []);

  // The fee that fills in by itself: the rule for cash, the markup for load
  function autoFee(nextKind: ServiceKind, amount: number): string {
    if (nextKind === "load") {
      return loadMarkup > 0 ? String(loadMarkup) : "";
    }
    const fee = feeFor(amount, feePer500, feeRanges);
    return fee > 0 ? String(fee) : "";
  }
  // The open function above is made once, so it reaches the NEWEST autoFee
  // (with the rule loaded from settings) through this ref
  const autoFeeRef = useRef(autoFee);
  autoFeeRef.current = autoFee;

  // Another wallet: what was typed for the old one doesn't apply
  useEffect(() => {
    setBalanceEditing(false);
    setBalanceText("");
    setBalanceError(null);
  }, [wallet]);

  function changeAmount(text: string) {
    setAmountText(text);
    setBalanceError(null); // a new amount: the old "Not saved" no longer applies
    if (!feeTouched) {
      setFeeText(autoFee(kind, parsePeso(text)));
    }
  }

  function changeFee(text: string) {
    setFeeText(text);
    setFeeTouched(true);
  }

  // The function above reads the newest remembered source through this ref
  const loadWalletRef = useRef(loadWallet);
  loadWalletRef.current = loadWallet;

  function chooseKind(next: ServiceKind) {
    setKind(next);
    // Load starts from where load came from last time; cash-in / cash-out
    // can't use the load SIM
    // (an own-named wallet may be removed since: then GCash)
    const last = loadWalletRef.current;
    const lastStillThere = !isCustomWallet(last) || balances[last] !== undefined;
    setWallet(next === "load" ? (lastStillThere ? last : "gcash") : isLoadWallet(wallet) ? "gcash" : wallet);
    setFeeTouched(false);
    setFeeText(autoFee(next, parsePeso(amountText)));
  }

  // One range box changed: copy the list, then replace that one text
  function changeRange(index: number, field: "upTo" | "fee", text: string) {
    setRangeTexts((before) => before.map((range, i) => (i === index ? { ...range, [field]: text } : range)));
    setRuleBad(false);
  }

  // "₱10 per ₱500 · Change": save a new rule, and use it right away
  function saveRule() {
    const value = parsePeso(ruleText);
    const ranges: FeeRange[] = [];
    let bad = isNaN(value) || value < 0;
    for (const range of rangeTexts) {
      if (range.upTo.trim() === "" && range.fee.trim() === "") {
        continue; // both boxes empty = no range
      }
      const upTo = parsePeso(range.upTo);
      const rangeFee = parsePeso(range.fee);
      if (isNaN(upTo) || upTo <= 0 || isNaN(rangeFee) || rangeFee < 0) {
        bad = true;
      } else {
        ranges.push({ upTo: upTo, fee: rangeFee });
      }
    }
    if (bad) {
      setRuleBad(true); // stay open, and say what's missing
      return;
    }
    ranges.sort((a, b) => a.upTo - b.upTo); // smallest amount first
    setRuleOpen(false);
    setFeePer500(value);
    setFeeRanges(ranges);
    setSetting(db, FEE_RULE_KEY, String(value)).catch((error) => console.log("Couldn't save the fee rule:", error));
    setSetting(db, FEE_RANGES_KEY, ranges.length > 0 ? JSON.stringify(ranges) : null).catch((error) =>
      console.log("Couldn't save the fee ranges:", error)
    );
    if (!feeTouched && kind !== "load") {
      const fee = feeFor(parsePeso(amountText), value, ranges);
      setFeeText(fee > 0 ? String(fee) : "");
    }
  }

  // One box changed: copy the four, then replace that one.
  // `keyof ServiceDetails` = one of its field names ("reference", "note"...)
  function changeDetail(field: keyof ServiceDetails, text: string) {
    setDetails((before) => ({ ...before, [field]: text }));
  }

  // "+ Name, number, reference, note": show the boxes, and read the old
  // records for the reused reference warning
  function openDetails() {
    setDetailsOpen(true);
    getServicesWithDetails(db)
      .then(setPastRecords)
      .catch((error) => console.log("Couldn't load the old records:", error));
  }

  // Was this reference number saved before? (a warning only, Save still works)
  const sameReference = findSameReference(pastRecords, details.reference);

  // Worked out while typing
  const amount = parsePeso(amountText);
  const fee = feeText.trim() === "" ? 0 : parsePeso(feeText);
  const valid = !isNaN(amount) && amount > 0 && !isNaN(fee) && fee >= 0 && (kind !== "cashout" || fee < amount);
  const moves = valid ? moneyMoves(kind, amount, fee) : null;
  const walletLabel = walletName(wallet, t("services.loadWallet"), balances[wallet]?.name);
  // The wallet chips: load can also come from a SIM provider (Globe, Smart,
  // DITO), or the old single Load SIM while it still has a balance
  // Only the SIMs whose balance was set on the GCash & load screen show here
  // (2026-11-06): a SIM you haven't set doesn't exist yet. "+ Add a load SIM"
  // takes you there.
  let walletChoices: ServiceWallet[] = [...MONEY_WALLETS];
  // The extra e-wallets (GoTyme, ShopeePay...) show the same way: only once set
  for (const extra of EXTRA_WALLETS) {
    if (balances[extra] !== undefined || wallet === extra) {
      walletChoices.push(extra);
    }
  }
  // The wallets the owner named themselves come after the built-in e-wallets
  for (const id of walletsInOrder(balances)) {
    if (isCustomWallet(id)) {
      walletChoices.push(id as ServiceWallet);
    }
  }
  let hiddenSims = 0; // the providers not set yet
  if (kind === "load") {
    for (const provider of LOAD_PROVIDERS) {
      if (balances[provider] !== undefined || wallet === provider) {
        walletChoices.push(provider);
      } else {
        hiddenSims = hiddenSims + 1;
      }
    }
    if (balances.load !== undefined || wallet === "load") {
      walletChoices.push("load");
    }
  }

  // This wallet's balance now (null = never set), and whether a cash-in or
  // load would need more than it has (a warning only: the owner may know better)
  const saved = balances[wallet] ?? null;
  // Money goes OUT of the wallet (cash-in, load): Sarry must know the balance
  const takesFromWallet = kind !== "cashout";
  // The box: never set (for money going out), or the owner is correcting it
  const showBalanceBox = balanceEditing || (saved === null && takesFromWallet);
  // A number typed in the box counts as the balance now
  const typedBalance = parsePeso(balanceText);
  const typedOk = balanceText.trim() !== "" && !isNaN(typedBalance) && typedBalance >= 0;
  let balance: WalletBalance | null = saved;
  if (showBalanceBox) {
    balance = typedOk ? { balance: typedBalance, setAt: "", name: null } : null;
  }
  // What it will have after this one (only once the amount is valid)
  const after = balance !== null && moves !== null ? Math.round((balance.balance + moves.wallet) * 100) / 100 : null;
  const notEnough = after !== null && after < 0;
  const lowAfter = after !== null && !notEnough && after < walletLowAt(wallet);

  // The history screen (wallet balances are set there)
  function openHistory() {
    setOpen(false);
    // as Href: the typed list of screens updates when the dev server runs
    router.push("/services" as Href);
  }

  async function save() {
    if (savingRef.current) {
      return;
    }
    // Not saveable: shake the box that's wrong (the reason shows under it)
    if (!valid) {
      if (isNaN(amount) || amount <= 0) {
        setAmountShake(amountShake + 1);
      } else {
        setFeeShake(feeShake + 1);
      }
      return;
    }
    // The wallet's balance first: unknown → type it; not enough → don't save
    // (the GCash transfer would fail too). The reason shows under the line.
    if (takesFromWallet && balance === null) {
      setBalanceError(t("services.needBalance", { wallet: walletLabel }));
      setBalanceShake(balanceShake + 1);
      return;
    }
    if (notEnough && balance !== null) {
      setBalanceError(t("services.notEnoughSave", { wallet: walletLabel, amount: formatPeso(balance.balance) }));
      setBalanceShake(balanceShake + 1);
      return;
    }
    savingRef.current = true;
    try {
      // A balance typed here is saved BEFORE the service, so the service
      // counts against it (both get the same time; services from then on count)
      if (showBalanceBox && typedOk) {
        await setWalletBalance(db, wallet, typedBalance);
      }
      const id = await addService(db, kind, wallet, amount, fee, kind === "load" ? undefined : details);
      if (kind === "load") {
        // The markup typed now is the one to start with next time, and so is
        // where the load came from
        setLoadMarkup(fee);
        setSetting(db, LOAD_MARKUP_KEY, String(fee)).catch((error) => console.log("Couldn't save the markup:", error));
        setLoadWallet(wallet);
        setSetting(db, LOAD_WALLET_KEY, wallet).catch((error) => console.log("Couldn't save the load source:", error));
      }
      saleDone(); // the same "done" buzz as a sale
      const message = t(`services.saved_${kind}`, { amount: formatPeso(amount), fee: formatPeso(fee), wallet: walletLabel });
      setShowSaved(true);
      setTimeout(() => {
        setOpen(false);
        setShowSaved(false);
        props.onSaved(id, message);
      }, 450);
    } catch (error) {
      console.error("Couldn't save the service:", error);
    }
    savingRef.current = false;
  }

  const kinds: { value: ServiceKind; label: string }[] = [
    { value: "cashin", label: t("services.cashin") },
    { value: "cashout", label: t("services.cashout") },
    { value: "load", label: t("services.load") },
  ];

  return (
    <Sheet visible={open} title={t("services.title")} onClose={() => setOpen(false)} scroll>
      {/* Cash-in · Cash-out · Load */}
      {/* The white pill slides to the kind you tap */}
      <View style={styles.segmentWrap}>
        <SlidingSegment
          options={kinds}
          value={kind}
          onChange={chooseKind}
          thumbColor={colors.card}
          textColor={colors.textSoft}
          textOnColor={colors.green}
          radius={radius.small}
          padding={4}
          minHeight={40}
        />
      </View>

      {/* Which wallet: GCash or Maya; load can also come from a SIM provider */}
      <View style={styles.walletRow}>
        {walletChoices.map((choice) => (
          <Pressable
            key={choice}
            style={[styles.walletChip, wallet === choice ? styles.walletChipOn : null]}
            onPress={() => setWallet(choice)}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityState={{ selected: wallet === choice }}
          >
            <WalletBadge wallet={choice} size={28} />
            <Text style={[styles.walletText, wallet === choice ? styles.walletTextOn : null]}>
              {walletName(choice, t("services.loadWallet"), balances[choice]?.name)}
            </Text>
          </Pressable>
        ))}
      </View>
      {/* SIMs not set yet aren't listed above: this opens the GCash & load screen, where you add one */}
      {hiddenSims > 0 ? (
        <Pressable onPress={openHistory} hitSlop={6} accessibilityRole="button">
          <Text style={styles.balanceLink}>+ {t("services.addLoad")} ›</Text>
        </Pressable>
      ) : null}
      {/* Always there: any bank or wallet can be added with its own name */}
      <Pressable onPress={openHistory} hitSlop={6} accessibilityRole="button">
        <Text style={styles.balanceLink}>+ {t("services.addWallet")} ›</Text>
      </Pressable>
      {/* What this wallet has now: typed here once, then always shown */}
      {showBalanceBox ? (
        <Input
          label={t("services.balanceBox", { wallet: walletLabel })}
          prefix="₱"
          keyboardType="decimal-pad"
          placeholder="0.00"
          value={balanceText}
          onChangeText={(text) => {
            setBalanceText(text);
            setBalanceError(null);
          }}
          shake={balanceShake}
          error={balanceError}
          containerStyle={styles.balanceBox}
        />
      ) : null}
      {balance !== null ? (
        // Before → after, so every cash-in / cash-out / load shows what it does
        // to the wallet. Red: not enough. Orange: low after this.
        <Text
          style={[
            styles.balanceLine,
            notEnough ? { color: colors.red } : lowAfter ? { color: colors.orange } : null,
          ]}
        >
          {after === null
            ? t("services.balance", { wallet: walletLabel, amount: formatPeso(balance.balance) })
            : notEnough
              ? t("services.notEnough", { wallet: walletLabel, amount: formatPeso(balance.balance) })
              : lowAfter
                ? t("services.lowAfter", { wallet: walletLabel, now: formatPeso(balance.balance), after: formatPeso(after) })
                : t("services.balanceAfter", { wallet: walletLabel, now: formatPeso(balance.balance), after: formatPeso(after) })}
        </Text>
      ) : null}
      {/* Not enough: why Save won't save, and the way out if GCash really has more */}
      {!showBalanceBox && balanceError !== null ? (
        <Shake trigger={balanceShake}>
          <Text style={[styles.balanceLine, { color: colors.red }]}>{balanceError}</Text>
        </Shake>
      ) : null}
      {!showBalanceBox && saved !== null && notEnough ? (
        <Pressable
          onPress={() => {
            setBalanceEditing(true);
            setBalanceText(String(saved.balance));
            setBalanceError(null);
          }}
          hitSlop={6}
          accessibilityRole="button"
        >
          <Text style={styles.balanceLink}>{t("services.hasMore", { wallet: walletLabel })} ›</Text>
        </Pressable>
      ) : null}

      <View style={styles.twoColumns}>
        <Input
          label={t(`services.amount_${kind}`)}
          prefix="₱"
          placeholder="500"
          keyboardType="decimal-pad"
          value={amountText}
          onChangeText={changeAmount}
          shake={amountShake}
          containerStyle={styles.flex1}
        />
        <Input
          label={kind === "load" ? t("services.markup") : t("services.fee")}
          prefix="₱"
          placeholder="0"
          keyboardType="decimal-pad"
          value={feeText}
          onChangeText={changeFee}
          shake={feeShake}
          containerStyle={styles.flex1}
        />
      </View>

      {/* One tap for a common amount (the fee fills in as if typed) */}
      <AmountChips
        amounts={kind === "load" ? [10, 20, 50, 100] : [100, 200, 500, 1000]}
        value={amountText}
        onPick={(amount) => changeAmount(String(amount))}
      />

      {/* The fee rule, with Change (cash-in / cash-out only) */}
      {kind !== "load" ? (
        ruleOpen ? (
          <View>
            {/* Own fees for small amounts: "up to ₱250" = "₱5" */}
            {rangeTexts.map((range, index) => (
              <View key={index} style={styles.ruleRow}>
                <Input
                  label={t("services.rangeUpTo")}
                  prefix="₱"
                  keyboardType="decimal-pad"
                  placeholder="250"
                  value={range.upTo}
                  onChangeText={(text) => changeRange(index, "upTo", text)}
                  containerStyle={styles.flex1}
                />
                <Input
                  label={t("services.rangeFee")}
                  prefix="₱"
                  keyboardType="decimal-pad"
                  placeholder="5"
                  value={range.fee}
                  onChangeText={(text) => changeRange(index, "fee", text)}
                  containerStyle={styles.flex1}
                />
                <Pressable
                  onPress={() => {
                    setRangeTexts((before) => before.filter((_, i) => i !== index));
                    setRuleBad(false);
                  }}
                  style={styles.rangeRemove}
                  accessibilityRole="button"
                  accessibilityLabel={t("services.rangeRemove")}
                >
                  <Icon name="close" size={22} color={colors.textMuted} />
                </Pressable>
              </View>
            ))}
            <Pressable
              onPress={() => setRangeTexts((before) => [...before, { upTo: "", fee: "" }])}
              style={styles.detailsLink}
              accessibilityRole="button"
            >
              <Text style={styles.balanceLink}>+ {t("services.rangeAdd")}</Text>
            </Pressable>
          <View style={styles.ruleRow}>
            <Input
              label={rangeTexts.length > 0 ? t("services.ruleLabelAbove") : t("services.ruleLabel")}
              prefix="₱"
              keyboardType="decimal-pad"
              value={ruleText}
              onChangeText={(text) => {
                setRuleText(text);
                setRuleBad(false);
              }}
              onSubmitEditing={saveRule}
              autoFocus
              containerStyle={styles.flex1}
            />
            <Button title={t("product.save")} color="green" size="small" onPress={saveRule} style={styles.ruleButton} />
          </View>
            {ruleBad ? <Text style={[styles.rule, { color: colors.red }]}>{t("services.ruleBad")}</Text> : null}
          </View>
        ) : (
          <Pressable
            onPress={() => {
              setRuleText(String(feePer500));
              setRangeTexts(feeRanges.map((range) => ({ upTo: String(range.upTo), fee: String(range.fee) })));
              setRuleBad(false);
              setRuleOpen(true);
            }}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.rule}>
              {feeRanges.map((range) => t("services.rangeLine", { upTo: formatPeso(range.upTo), fee: formatPeso(range.fee) }) + " · ").join("")}
              {feeRanges.length > 0
                ? t("services.ruleAbove", { fee: formatPeso(feePer500) })
                : t("services.rule", { fee: formatPeso(feePer500) })}{" "}
              · <Text style={styles.ruleLink}>{t("services.change")}</Text>
            </Text>
          </Pressable>
        )
      ) : null}

      {/* What happens, before saving */}
      {moves !== null ? (
        <View style={styles.result}>
          {kind === "cashout" ? (
            <Text style={styles.resultMain}>{t("services.giveCash", { amount: formatPeso(-moves.drawer) })}</Text>
          ) : (
            <Text style={styles.resultMain}>{t("services.takeCash", { amount: formatPeso(moves.drawer) })}</Text>
          )}
          <Text style={styles.resultLine}>
            {t("services.walletMove", {
              wallet: walletLabel,
              amount: (moves.wallet >= 0 ? "+" : "−") + formatPeso(Math.abs(moves.wallet)),
            })}
          </Text>
          <Text style={[styles.resultLine, { color: colors.green }]}>{t("services.youEarn", { amount: formatPeso(fee) })}</Text>
        </View>
      ) : kind === "cashout" && !isNaN(amount) && !isNaN(fee) && fee >= amount && amount > 0 ? (
        <Text style={[styles.rule, { color: colors.red }]}>{t("services.feeTooBig")}</Text>
      ) : null}

      {/* Who it was, for the record. All optional. */}
      {kind === "load" ? null : !detailsOpen ? (
        <Pressable onPress={openDetails} style={styles.detailsLink} accessibilityRole="button">
          <Text style={styles.balanceLink}>+ {t("services.addDetails")} ›</Text>
        </Pressable>
      ) : (
        <View style={styles.details}>
          <Input
            label={t("services.personName")}
            value={details.customerName}
            onChangeText={(text) => changeDetail("customerName", text)}
            autoCapitalize="words"
            maxLength={60}
          />
          <Input
            label={t("services.personNumber")}
            value={details.customerNumber}
            onChangeText={(text) => changeDetail("customerNumber", text)}
            keyboardType="phone-pad"
            maxLength={20}
          />
          <Input
            label={t("services.refNumber")}
            value={details.reference}
            onChangeText={(text) => changeDetail("reference", text)}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={40}
          />
          {sameReference !== null ? (
            <Text style={[styles.balanceLine, { color: colors.orange }]}>
              {t("services.refUsed", {
                kind: sameReference.kind === "cashin" ? t("services.cashin") : t("services.cashout"),
                amount: formatPeso(sameReference.amount),
                at: dayAndTime(sameReference.at),
              })}
            </Text>
          ) : null}
          <Input
            label={t("services.personNote")}
            value={details.note}
            onChangeText={(text) => changeDetail("note", text)}
            maxLength={200}
          />
        </View>
      )}

      <Button
        title={t("services.save")}
        cartoon="phone"
        color="green"
        size="big"
        done={showSaved}
        doneTitle={t("form.saved")}
        onPress={save}
        style={styles.saveButton}
      />
      {/* Past services: see them, delete a mistake (PIN) */}
      <Pressable
        onPress={openHistory}
        hitSlop={10}
        style={styles.historyLink}
        accessibilityRole="link"
      >
        <Text style={styles.ruleLink}>{t("services.history")}</Text>
      </Pressable>
    </Sheet>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    flex1: {
      flex: 1,
    },
    // The grey track behind the sliding pill
    segmentWrap: {
      flexDirection: "row",
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
    },
    balanceLine: {
      marginTop: 6,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    balanceBox: {
      marginTop: 10,
    },
    balanceLink: {
      marginTop: 6,
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.blue,
    },
    walletRow: {
      flexDirection: "row",
      flexWrap: "wrap", // load has up to five choices: they wrap to a second line
      gap: 8,
      marginTop: 12,
    },
    walletChip: {
      minHeight: 40,
      paddingLeft: 6,
      paddingRight: 14,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    walletChipOn: {
      borderColor: colors.blue,
      backgroundColor: colors.blueBg,
    },
    walletText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    walletTextOn: {
      color: colors.blue,
    },
    twoColumns: {
      flexDirection: "row",
      gap: 10,
      marginTop: 12,
    },
    rule: {
      marginTop: 6,
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    ruleLink: {
      fontFamily: fonts.label,
      color: colors.green,
    },
    ruleRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 8,
      marginTop: 6,
    },
    rangeRemove: {
      width: 48,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
    },
    ruleButton: {
      marginBottom: 2,
    },
    result: {
      gap: 2,
      marginTop: 12,
      padding: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.greenBg,
    },
    resultMain: {
      fontSize: font(16),
      fontFamily: fonts.money,
      color: colors.text,
    },
    resultLine: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    // A full 48 px line to tap
    detailsLink: {
      minHeight: 48,
      justifyContent: "center",
      marginTop: 6,
    },
    details: {
      gap: 10,
      marginTop: 12,
    },
    saveButton: {
      marginTop: 14,
    },
    historyLink: {
      alignSelf: "center",
      marginTop: 12,
      paddingVertical: 4,
    },
  });
}
