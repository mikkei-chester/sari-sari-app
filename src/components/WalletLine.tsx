import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, StyleProp, StyleSheet, Text, TextStyle, View } from "react-native";

import { WalletBalance } from "@/db";
import { isLoadWallet, walletLowAt, walletName, walletsInOrder } from "@/services";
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
  compact?: boolean; // Home: one total + a low warning, not every wallet
};

export default function WalletLine(props: WalletLineProps) {
  const { t } = useTranslation();
  const styles = useStyles(makeStyles);

  // "GCash ₱1,500", "Load SIM ₱80 (low)"
  const parts: string[] = [];
  const lowNames: string[] = []; // wallets under their warning level
  let total = 0; // GCash, Maya and the other e-wallets (real money)
  let loadTotal = 0; // load credit on the SIMs: not added to the total above
  let moneyCount = 0;
  for (const wallet of walletsInOrder(props.balances)) {
    const now = props.balances[wallet]; // only wallets that were set are in the list
    const name = walletName(wallet, t("services.loadWallet"), now.name);
    const amount = props.hidden ? "₱ ••••" : formatPeso(now.balance);
    const low = !props.hidden && now.balance < walletLowAt(wallet);
    if (isLoadWallet(wallet)) {
      loadTotal += now.balance;
    } else {
      total += now.balance;
      moneyCount += 1;
    }
    if (low) {
      lowNames.push(name);
    }
    parts.push(low ? t("services.walletPartLow", { wallet: name, amount: amount }) : `${name} ${amount}`);
  }
  if (parts.length === 0) {
    return null;
  }

  // Compact (Home): one quiet row, "Wallets ₱920.00 ›". A small orange dot and
  // "Maya low" show up only when a wallet needs topping up.
  if (props.compact) {
    // Only load SIMs set (no e-wallet)? Then the row is about load
    const shownTotal = moneyCount > 0 ? total : loadTotal;
    const totalText = t(moneyCount > 0 ? "services.walletsTotal" : "services.loadTotal", {
      amount: props.hidden ? "₱ ••••" : formatPeso(shownTotal),
    });
    let lowText = "";
    if (lowNames.length === 1) {
      lowText = t("services.walletOneLow", { wallet: lowNames[0] });
    } else if (lowNames.length > 1) {
      lowText = t("services.walletManyLow", { count: lowNames.length });
    }
    return (
      <Pressable
        onPress={() => router.push("/services")}
        hitSlop={8}
        style={styles.compactRow}
        accessibilityRole="link"
        accessibilityLabel={`${t("services.walletsTitle")}: ${parts.join(", ")}`}
      >
        <Text style={[styles.text, props.textStyle]} numberOfLines={1}>
          {totalText}
        </Text>
        {lowText !== "" ? (
          <View style={styles.lowPill}>
            <View style={styles.lowDot} />
            <Text style={[styles.text, props.textStyle]} numberOfLines={1}>
              {lowText}
            </Text>
          </View>
        ) : null}
        <Text style={[styles.text, props.textStyle]}>›</Text>
      </Pressable>
    );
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
      // Android adds invisible space above and below the letters; without
      // this the dot next to "Maya low" looks higher than the word
      includeFontPadding: false,
      textAlignVertical: "center",
    },
    compactRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    lowPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    // Sized from the text (so it stays round and in proportion at every text size)
    lowDot: {
      width: font(7),
      height: font(7),
      borderRadius: font(7) / 2,
      backgroundColor: colors.orange, // orange: needs a top-up
      // The row centres the dot on the whole line, but lowercase letters sit
      // lower than that middle, so the dot looked too high. This moves it
      // down to the middle of the small letters. It's in font() units, so it
      // grows and shrinks with the text size setting.
      transform: [{ translateY: font(2.5) }],
    },
  });
}
