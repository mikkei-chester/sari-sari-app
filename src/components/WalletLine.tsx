import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, StyleProp, StyleSheet, Text, TextStyle } from "react-native";

import { WalletBalance } from "@/db";
import { walletLowAt, walletName } from "@/services";
import { fonts, formatPeso } from "@/theme";
import { Theme, useStyles } from "@/useTheme";

// One line with what each wallet has: "GCash ₱1,500 · Load SIM ₱80 (low)".
// Only wallets the owner has set. Tap = the wallets (GCash & load history).
// Home shows it on the money card, the Report under GCash & load.
//   <WalletLine balances={walletBalances} hidden={hideMoney} textStyle={...} />
type WalletLineProps = {
  balances: Record<string, WalletBalance>;
  hidden?: boolean; // the money card's Hide: amounts become "••••"
  textStyle?: StyleProp<TextStyle>; // color / size where it's shown
};

const ORDER = ["gcash", "maya", "load_globe", "load_smart", "load_dito", "load"];

export default function WalletLine(props: WalletLineProps) {
  const { t } = useTranslation();
  const styles = useStyles(makeStyles);

  // "GCash ₱1,500", "Load SIM ₱80 (low)"
  const parts: string[] = [];
  for (const wallet of ORDER) {
    const now = props.balances[wallet];
    if (now === undefined) {
      continue; // never set: not shown
    }
    const name = walletName(wallet, t("services.loadWallet"));
    const amount = props.hidden ? "₱ ••••" : formatPeso(now.balance);
    const low = !props.hidden && now.balance < walletLowAt(wallet);
    parts.push(low ? t("services.walletPartLow", { wallet: name, amount: amount }) : `${name} ${amount}`);
  }
  if (parts.length === 0) {
    return null;
  }

  return (
    <Pressable
      onPress={() => router.push("/services")}
      hitSlop={8}
      accessibilityRole="link"
      accessibilityLabel={`${t("services.walletsTitle")}: ${parts.join(", ")}`}
    >
      <Text style={[styles.text, props.textStyle]} numberOfLines={2}>
        {parts.join("  ·  ")} ›
      </Text>
    </Pressable>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    text: {
      fontSize: font(12),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
  });
}
