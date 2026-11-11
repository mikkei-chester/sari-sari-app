import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fonts, formatPeso } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// One bar: a short label under it ("Mon") and its value
export type Bar = {
  label: string;
  value: number;
  highlight?: boolean; // e.g. today: drawn in the strong color
};

type BarChartProps = {
  bars: Bar[];
  height?: number; // the tallest bar, in pixels (default 110)
  showValues?: boolean; // the amount above each bar (default true)
  money?: boolean; // values are pesos (default true); false = plain counts
};

// A simple bar chart made of plain Views: no chart library needed.
// Each bar's height = its value ÷ the biggest value × the chart height.
// Only the numbers that matter show (the marked bar and the biggest); tap any
// bar to see its own number. A number on every bar was too much to read.
export default function BarChart(props: BarChartProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const height = props.height ?? 110;
  const showValues = props.showValues ?? true;
  const money = props.money ?? true;
  // The bar that was tapped (null = none)
  const [picked, setPicked] = useState<number | null>(null);

  // The biggest value decides the scale. Math.max(...list) = the largest number.
  // At least 1, so an all-zero week doesn't divide by 0.
  const values = props.bars.map((bar) => bar.value);
  const biggest = Math.max(1, ...values);

  return (
    <View style={styles.chart}>
      {props.bars.map((bar, index) => {
        const barHeight = (bar.value / biggest) * height;
        // Whole pesos: centavos don't fit over a bar, and don't matter on a chart
        const amount = money ? formatPeso(Math.round(bar.value)).replace(".00", "") : String(bar.value);
        const isPicked = picked === index;
        const strong = bar.highlight === true || isPicked;
        const showValue = showValues && bar.value > 0 && (strong || bar.value === biggest);
        return (
          // `key` = a unique name for each item made by .map(), so React can
          // tell them apart (like keyExtractor in a FlatList)
          <Pressable
            key={index}
            style={styles.column}
            onPress={() => setPicked(isPicked ? null : index)}
            accessibilityRole="button"
            accessibilityLabel={`${bar.label}: ${amount}`}
          >
            {/* Short amount above the bar, e.g. "₱540" (no centavos, to fit).
                The empty text keeps its height, so nothing moves on a tap */}
            {showValues ? (
              <Text style={[styles.value, strong ? styles.valueStrong : null]} numberOfLines={1} adjustsFontSizeToFit>
                {showValue ? amount : ""}
              </Text>
            ) : null}
            <View
              style={[
                styles.bar,
                {
                  // at least 3 px, so a day with sales never looks empty
                  height: bar.value > 0 ? Math.max(3, barHeight) : 3,
                  backgroundColor: colors.green,
                  // The others are lighter, but still easy to see; a day with
                  // nothing is only a faint line
                  opacity: strong ? 1 : bar.value > 0 ? 0.35 : 0.12,
                },
              ]}
            />
            <Text style={[styles.label, strong ? styles.labelToday : null]} numberOfLines={1}>
              {bar.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    chart: {
      flexDirection: "row",
      alignItems: "stretch", // every column is as tall as the tallest
      gap: 6,
    },
    column: {
      flex: 1,
      alignItems: "center",
      justifyContent: "flex-end", // the whole column can be tapped, above the bar too
    },
    value: {
      fontSize: font(11),
      color: colors.textMuted,
      marginBottom: 2,
    },
    valueStrong: {
      fontFamily: fonts.label,
      color: colors.text,
    },
    bar: {
      width: "100%",
      borderRadius: 6,
    },
    label: {
      fontSize: font(11),
      color: colors.textMuted,
      marginTop: 4,
    },
    labelToday: {
      color: colors.green,
      fontFamily: fonts.label,
    },
  });
}
