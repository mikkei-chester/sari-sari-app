import { Href, router } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Button from "@/components/Button";
import Input from "@/components/Input";
import Sheet from "@/components/Sheet";
import SlidingSegment from "@/components/SlidingSegment";
import AmountChips from "@/components/AmountChips";
import { addService, getSetting, setSetting } from "@/db";
import { saleDone } from "@/feedback";
import {
  DEFAULT_FEE_PER_500,
  FEE_RULE_KEY,
  feeFor,
  LOAD_MARKUP_KEY,
  moneyMoves,
  ServiceKind,
  ServiceWallet,
} from "@/services";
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
  const [loadMarkup, setLoadMarkup] = useState(0);
  // "Change" under the fee: the rule's box is open
  const [ruleOpen, setRuleOpen] = useState(false);
  const [ruleText, setRuleText] = useState("");
  const savingRef = useRef(false); // a double tap saves once
  // "✓ Saved" on the button for a moment before the sheet closes
  const [showSaved, setShowSaved] = useState(false);
  // A wrong amount: the box shakes (the number changes = one shake)
  const [amountShake, setAmountShake] = useState(0);
  const [feeShake, setFeeShake] = useState(0);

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
      setOpen(true);
    };
  }, []);

  useEffect(() => {
    async function loadRules() {
      try {
        const rule = await getSetting(db, FEE_RULE_KEY);
        const markup = await getSetting(db, LOAD_MARKUP_KEY);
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
    const fee = feeFor(amount, feePer500);
    return fee > 0 ? String(fee) : "";
  }
  // The open function above is made once, so it reaches the NEWEST autoFee
  // (with the rule loaded from settings) through this ref
  const autoFeeRef = useRef(autoFee);
  autoFeeRef.current = autoFee;

  function changeAmount(text: string) {
    setAmountText(text);
    if (!feeTouched) {
      setFeeText(autoFee(kind, parsePeso(text)));
    }
  }

  function changeFee(text: string) {
    setFeeText(text);
    setFeeTouched(true);
  }

  function chooseKind(next: ServiceKind) {
    setKind(next);
    setWallet(next === "load" ? "load" : wallet === "load" ? "gcash" : wallet);
    setFeeTouched(false);
    setFeeText(autoFee(next, parsePeso(amountText)));
  }

  // "₱10 per ₱500 · Change": save a new rule, and use it right away
  function saveRule() {
    const value = parsePeso(ruleText);
    setRuleOpen(false);
    if (isNaN(value) || value < 0) {
      return;
    }
    setFeePer500(value);
    setSetting(db, FEE_RULE_KEY, String(value)).catch((error) => console.log("Couldn't save the fee rule:", error));
    if (!feeTouched && kind !== "load") {
      const fee = feeFor(parsePeso(amountText), value);
      setFeeText(fee > 0 ? String(fee) : "");
    }
  }

  // Worked out while typing
  const amount = parsePeso(amountText);
  const fee = feeText.trim() === "" ? 0 : parsePeso(feeText);
  const valid = !isNaN(amount) && amount > 0 && !isNaN(fee) && fee >= 0 && (kind !== "cashout" || fee < amount);
  const moves = valid ? moneyMoves(kind, amount, fee) : null;
  const walletName = wallet === "gcash" ? "GCash" : wallet === "maya" ? "Maya" : t("services.loadWallet");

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
    savingRef.current = true;
    try {
      const id = await addService(db, kind, wallet, amount, fee);
      if (kind === "load") {
        // The markup typed now is the one to start with next time
        setLoadMarkup(fee);
        setSetting(db, LOAD_MARKUP_KEY, String(fee)).catch((error) => console.log("Couldn't save the markup:", error));
      }
      saleDone(); // the same "done" buzz as a sale
      const message = t(`services.saved_${kind}`, { amount: formatPeso(amount), fee: formatPeso(fee), wallet: walletName });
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
    <Sheet visible={open} title={t("services.title")} onClose={() => setOpen(false)}>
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

      {/* GCash or Maya (load uses the load wallet) */}
      {kind !== "load" ? (
        <View style={styles.walletRow}>
          {(["gcash", "maya"] as ServiceWallet[]).map((choice) => (
            <Pressable
              key={choice}
              style={[styles.walletChip, wallet === choice ? styles.walletChipOn : null]}
              onPress={() => setWallet(choice)}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityState={{ selected: wallet === choice }}
            >
              <Text style={[styles.walletText, wallet === choice ? styles.walletTextOn : null]}>
                {choice === "gcash" ? "GCash" : "Maya"}
              </Text>
            </Pressable>
          ))}
        </View>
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
          <View style={styles.ruleRow}>
            <Input
              label={t("services.ruleLabel")}
              prefix="₱"
              keyboardType="decimal-pad"
              value={ruleText}
              onChangeText={setRuleText}
              onSubmitEditing={saveRule}
              autoFocus
              containerStyle={styles.flex1}
            />
            <Button title={t("product.save")} color="green" size="small" onPress={saveRule} style={styles.ruleButton} />
          </View>
        ) : (
          <Pressable
            onPress={() => {
              setRuleText(String(feePer500));
              setRuleOpen(true);
            }}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.rule}>
              {t("services.rule", { fee: formatPeso(feePer500) })} · <Text style={styles.ruleLink}>{t("services.change")}</Text>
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
              wallet: walletName,
              amount: (moves.wallet >= 0 ? "+" : "−") + formatPeso(Math.abs(moves.wallet)),
            })}
          </Text>
          <Text style={[styles.resultLine, { color: colors.green }]}>{t("services.youEarn", { amount: formatPeso(fee) })}</Text>
        </View>
      ) : kind === "cashout" && !isNaN(amount) && !isNaN(fee) && fee >= amount && amount > 0 ? (
        <Text style={[styles.rule, { color: colors.red }]}>{t("services.feeTooBig")}</Text>
      ) : null}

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
        onPress={() => {
          setOpen(false);
          // as Href: the typed list of screens updates when the dev server runs
          router.push("/services" as Href);
        }}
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
    walletRow: {
      flexDirection: "row",
      gap: 8,
      marginTop: 12,
    },
    walletChip: {
      minHeight: 36,
      paddingHorizontal: 16,
      justifyContent: "center",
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
