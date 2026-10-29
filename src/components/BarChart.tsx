import { StyleSheet, Text, View } from "react-native";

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
export default function BarChart(props: BarChartProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const height = props.height ?? 110;
  const showValues = props.showValues ?? true;
  const money = props.money ?? true;

  // The biggest value decides the scale. Math.max(...list) = the largest number.
  // At least 1, so an all-zero week doesn't divide by 0.
  const values = props.bars.map((bar) => bar.value);
  const biggest = Math.max(1, ...values);

  return (
    <View style={styles.chart}>
      {props.bars.map((bar, index) => {
        const barHeight = (bar.value / biggest) * height;
        return (
          // `key` = a unique name for each item made by .map(), so React can
          // tell them apart (like keyExtractor in a FlatList)
          <View key={index} style={styles.column}>
            {/* Short amount above the bar, e.g. "₱540" (no centavos, to fit) */}
            {showValues ? (
              <Text style={styles.value} numberOfLines={1}>
                {bar.value <= 0 ? "" : money ? formatPeso(bar.value).replace(".00", "") : String(bar.value)}
              </Text>
            ) : null}
            <View
              style={[
                styles.bar,
                {
                  // at least 3 px, so a day with sales never looks empty
                  height: bar.value > 0 ? Math.max(3, barHeight) : 3,
                  backgroundColor: bar.highlight ? colors.green : colors.greenBg,
                },
              ]}
            />
            <Text style={[styles.label, bar.highlight ? styles.labelToday : null]}>{bar.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    chart: {
      flexDirection: "row",
      alignItems: "flex-end", // bars stand on the bottom line
      gap: 6,
    },
    column: {
      flex: 1,
      alignItems: "center",
    },
    value: {
      fontSize: font(9),
      color: colors.textMuted,
      marginBottom: 2,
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
