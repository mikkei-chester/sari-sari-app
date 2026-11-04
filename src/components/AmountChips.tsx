import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";

import { keyTap } from "@/feedback";
import { fonts, formatPeso } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// A row of common amounts (₱20 · ₱50 · ₱100 · ₱500): one tap fills the
// amount box, instead of typing at the counter. The chip that matches the
// box right now is green. Used by Bayad, GCash & load, and Home's Other amount.
//   <AmountChips amounts={[20, 50, 100, 500]} value={paymentText} onPick={(n) => setPaymentText(String(n))} />
type AmountChipsProps = {
  amounts: number[];
  value: string; // what the box says now (to show which chip matches)
  onPick: (amount: number) => void;
  style?: StyleProp<ViewStyle>;
};

export default function AmountChips(props: AmountChipsProps) {
  const styles = useStyles(makeStyles);
  return (
    <View style={[styles.row, props.style]}>
      {props.amounts.map((amount) => {
        const on = Number(props.value) === amount;
        return (
          <Pressable
            key={amount}
            style={({ pressed }) => [styles.chip, on ? styles.chipOn : null, pressed ? styles.pressed : null]}
            onPress={() => {
              keyTap();
              props.onPick(amount);
            }}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
          >
            {/* "₱500" (no centavos on a chip: ".00" is noise here) */}
            <Text style={[styles.chipText, on ? styles.chipTextOn : null]}>{formatPeso(amount).replace(".00", "")}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 8,
    },
    chip: {
      minHeight: 36,
      paddingHorizontal: 14,
      justifyContent: "center",
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
    },
    chipOn: {
      backgroundColor: colors.green,
      borderColor: colors.green,
    },
    pressed: {
      opacity: 0.7,
    },
    chipText: {
      fontSize: font(14),
      fontFamily: fonts.label,
      fontVariant: ["tabular-nums"],
      color: colors.text,
    },
    chipTextOn: {
      color: colors.white,
    },
  });
}
