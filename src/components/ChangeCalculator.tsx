import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Input from "@/components/Input";
import Money from "@/components/Money";
import { fonts, formatPeso, parsePeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// The change calculator (sukli): tap what the customer gave → the change,
// and which bills / coins to hand back.
//   <ChangeCalculator total={63} />

// Philippine bills and coins, biggest first
const PESO_PIECES = [1000, 500, 200, 100, 50, 20, 10, 5, 1];

// The chips to tap ("Sakto" = exact amount, no change)
const GIVEN_CHOICES = [20, 50, 100, 200, 500, 1000];

// Which bills/coins make up an amount, e.g. 37 → [20, 10, 5, 1, 1].
// The "greedy" way: take the biggest piece that still fits, again and again.
// Cents left over (like ₱0.50) are returned separately.
function splitIntoBills(amount: number): { pieces: number[]; cents: number } {
  const pieces: number[] = [];
  let left = Math.floor(amount);
  for (const piece of PESO_PIECES) {
    while (left >= piece) {
      pieces.push(piece);
      left = left - piece;
    }
  }
  // Work in centavos so 0.1 + 0.2 style rounding errors don't show up
  const cents = (Math.round(amount * 100) % 100) / 100;
  return { pieces: pieces, cents: cents };
}

type ChangeCalculatorProps = {
  total: number; // what the customer has to pay
  // Optional: told every time the cash amount changes (null = cleared), so a
  // receipt can save it. A function passed in as a prop, called by this component.
  onGivenChange?: (given: number | null) => void;
  // Optional: an amount to start with (the calculator is closed and opened again,
  // or the receipt shows what was entered before). Only read when it first appears.
  initialGiven?: number | null;
  // Optional: true = "To pay ₱168.00" at the top. For sheets where the total
  // isn't on screen anywhere else (Home's Sukli). Left out = not shown.
  showTotal?: boolean;
};

export default function ChangeCalculator(props: ChangeCalculatorProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  // How much the customer handed over. null = nothing tapped yet.
  const startGiven = props.initialGiven ?? null; // ?? = "if it is undefined, use null"
  const [given, setGiven] = useState<number | null>(startGiven);
  // "Other": the owner types an odd amount, like ₱150. If we start with an amount
  // that has no chip (not Sakto, not ₱20/50/...), show it in the typing box.
  const startIsOdd =
    startGiven !== null && startGiven !== props.total && !GIVEN_CHOICES.includes(startGiven);
  const [typing, setTyping] = useState(startIsOdd);
  const [typedText, setTypedText] = useState(startIsOdd ? String(startGiven) : "");

  // Only the bills that are enough to pay (₱20 makes no sense for a ₱63 total)
  const choices = GIVEN_CHOICES.filter((amount) => amount >= props.total);

  // Keep the amount here AND tell the parent (if it asked to be told)
  function updateGiven(amount: number | null) {
    setGiven(amount);
    if (props.onGivenChange !== undefined) {
      props.onGivenChange(amount);
    }
  }

  function pick(amount: number) {
    setTyping(false);
    updateGiven(amount);
  }

  function typeAmount(text: string) {
    setTypedText(text);
    const amount = parsePeso(text); // "1,000" works too
    // An empty or wrong amount clears the result instead of showing nonsense
    if (text.trim() === "" || Number.isNaN(amount)) {
      updateGiven(null);
    } else {
      updateGiven(amount);
    }
  }

  // The change is NOT kept in state: it's worked out from `given` on every
  // redraw, so it can never be out of date.
  let change = 0;
  if (given !== null) {
    change = Math.round((given - props.total) * 100) / 100;
  }
  const split = splitIntoBills(Math.max(change, 0));

  return (
    <View style={styles.box}>
      {props.showTotal === true ? (
        <View style={styles.totalBlock}>
          <Text style={styles.label}>{t("sukli.toPay")}</Text>
          <Text style={styles.totalAmount}>{formatPeso(props.total)}</Text>
        </View>
      ) : null}
      <Text style={styles.label}>{t("sukli.gave")}</Text>
      <View style={styles.chipRow}>
        <Chip label={t("sukli.exact")} on={given === props.total && !typing} onPress={() => pick(props.total)} />
        {choices.map((amount) => (
          <Chip
            key={amount}
            label={amount === 1000 ? "₱1k" : "₱" + amount}
            on={given === amount && !typing}
            onPress={() => pick(amount)}
          />
        ))}
        <Chip
          label={t("sukli.other")}
          on={typing}
          onPress={() => {
            setTyping(true);
            typeAmount(typedText);
          }}
        />
      </View>

      {typing ? (
        <Input
          prefix="₱"
          keyboardType="decimal-pad"
          placeholder={t("sukli.typeHint")}
          value={typedText}
          onChangeText={typeAmount}
          autoFocus
          containerStyle={styles.typed}
        />
      ) : null}

      {/* The answer */}
      {given !== null && change < 0 ? (
        <View style={[styles.result, styles.resultTop, { backgroundColor: colors.redBg }]}>
          <Text style={[styles.resultLabel, { color: colors.red }]}>{t("sukli.short")}</Text>
          <Money value={-change} size={22} color={colors.red} />
        </View>
      ) : null}
      {given !== null && change >= 0 ? (
        <View style={[styles.result, { backgroundColor: colors.greenBg }]}>
          <View style={styles.resultTop}>
            <Text style={[styles.resultLabel, { color: colors.green }]}>{t("sukli.change")}</Text>
            <Money value={change} size={22} color={colors.green} />
          </View>
          {change === 0 ? (
            <Text style={styles.pieces}>{t("sukli.none")}</Text>
          ) : (
            <View style={styles.pieceRow}>
              {groupPieces(split.pieces).map((group) => (
                <View key={group.value} style={styles.piece}>
                  <Text style={styles.pieceText}>
                    ₱{group.value}
                    {group.count > 1 ? ` × ${group.count}` : ""}
                  </Text>
                </View>
              ))}
              {split.cents > 0 ? (
                <View style={styles.piece}>
                  <Text style={styles.pieceText}>{formatPeso(split.cents)}</Text>
                </View>
              ) : null}
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

// The same bill together: [20, 20, 5, 1, 1, 1] → ₱20 × 2, ₱5, ₱1 × 3. Quicker
// to count out, and it takes less room.
function groupPieces(pieces: number[]): { value: number; count: number }[] {
  const groups: { value: number; count: number }[] = [];
  for (const piece of pieces) {
    const existing = groups.find((group) => group.value === piece);
    if (existing !== undefined) {
      existing.count = existing.count + 1;
    } else {
      groups.push({ value: piece, count: 1 });
    }
  }
  return groups;
}

// One tappable chip. Small component in the same file: only used here.
function Chip(props: { label: string; on: boolean; onPress: () => void }) {
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      style={[styles.chip, props.on ? styles.chipOn : null]}
      onPress={props.onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityState={{ selected: props.on }}
    >
      <Text style={[styles.chipText, props.on ? styles.chipTextOn : null]}>{props.label}</Text>
    </Pressable>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    box: {
      marginTop: 14,
    },
    // "To pay ₱168.00" (only with showTotal)
    totalBlock: {
      alignItems: "center",
      marginBottom: 12,
    },
    totalAmount: {
      fontSize: font(28),
      fontFamily: fonts.money,
      color: colors.text,
    },
    label: {
      fontSize: font(13),
      color: colors.textMuted,
      textAlign: "center",
      marginBottom: 6,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "center",
      gap: 6,
    },
    chip: {
      paddingVertical: 7,
      paddingHorizontal: 12,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipOn: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    chipText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    chipTextOn: {
      color: colors.white,
    },
    typed: {
      marginTop: 10,
    },
    result: {
      marginTop: 12,
      padding: 12,
      borderRadius: radius.medium,
      gap: 8,
    },
    resultTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    resultLabel: {
      fontSize: font(15),
      fontFamily: fonts.label,
    },
    pieceRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
    },
    piece: {
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: radius.small,
      backgroundColor: colors.card,
    },
    pieceText: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.text,
    },
    pieces: {
      fontSize: font(13),
      color: colors.textSoft,
    },
  });
}
