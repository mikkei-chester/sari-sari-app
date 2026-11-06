import { StyleSheet, Text, View } from "react-native";

import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { isCustomWallet } from "@/services";
import { Colors, fonts } from "@/theme";
import { useTheme } from "@/useTheme";

// A small badge that says which wallet a balance is: GCash, Maya, or a load
// SIM (Globe, Smart, DITO). Sarry-style (2026-11-06): one of Sarry's cartoon
// icons (thick outline, flat fills) in a soft tinted circle, the same look as
// every other list row in the app. They are our own drawings, NOT the
// companies' logos (those are trademarks, so we don't copy them).
// They are told apart by color AND drawing, never by color alone:
//   GCash  blue    coin
//   Maya   green   wallet
//   GoTyme purple  bank card
//   ShopeePay yellow shopping bag
//   Coins.ph  blue  stacked coins
//   GrabPay   green map pin
//   Globe  purple  globe
//   Smart  yellow  SIM card
//   DITO   red     tower
// The name is always written next to it, too.
//   <WalletBadge wallet="load_globe" size={42} />
type WalletBadgeProps = {
  wallet: string;
  size?: number; // width and height in px (default 42, like a ListRow icon)
};

// Which cartoon each wallet uses (src/icons/cartoonIcons.ts)
const CARTOON: Record<string, CartoonIconName> = {
  gcash: "wallet-gcash",
  maya: "wallet-maya",
  gotyme: "wallet-gotyme",
  shopeepay: "wallet-shopeepay",
  coins: "wallet-coins",
  grabpay: "wallet-grabpay",
  load_globe: "load-globe",
  load_smart: "load-smart",
  load_dito: "load-dito",
};

// One color pair per wallet (all from the theme, so dark mode follows):
// `tint` is the soft circle behind the icon, `color` the strong one.
export function walletColors(wallet: string, colors: Colors): { color: string; tint: string } {
  if (wallet === "gcash") {
    return { color: colors.blue, tint: colors.blueBg };
  }
  if (wallet === "maya") {
    return { color: colors.green, tint: colors.greenBg };
  }
  if (wallet === "gotyme") {
    return { color: colors.purple, tint: colors.purpleBg };
  }
  if (wallet === "shopeepay") {
    return { color: colors.yellow, tint: colors.yellowBg };
  }
  if (wallet === "coins") {
    return { color: colors.blue, tint: colors.blueBg };
  }
  if (wallet === "grabpay") {
    return { color: colors.green, tint: colors.greenBg };
  }
  if (wallet === "load_globe") {
    return { color: colors.purple, tint: colors.purpleBg };
  }
  if (wallet === "load_smart") {
    return { color: colors.yellow, tint: colors.yellowBg };
  }
  if (wallet === "load_dito") {
    return { color: colors.red, tint: colors.redBg };
  }
  return { color: colors.textSoft, tint: colors.greyBg };
}

export default function WalletBadge(props: WalletBadgeProps) {
  const { colors } = useTheme();
  const size = props.size !== undefined ? props.size : 42;
  const tint = walletColors(props.wallet, colors).tint;
  // An own-named wallet has one shared purse drawing; its name is written next to it
  const cartoon = isCustomWallet(props.wallet) ? "wallet-custom" : CARTOON[props.wallet];

  return (
    <View
      style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: tint }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {cartoon !== undefined ? (
        // A fixed-size picture: it doesn't grow with the text size setting
        <SarryIcon name={cartoon} size={Math.round(size * 0.62)} />
      ) : (
        // The old single "Load SIM" balance has no drawing: just the word
        <Text
          style={{ fontSize: Math.round(size * 0.28), fontFamily: fonts.title, color: colors.textSoft }}
          numberOfLines={1}
          allowFontScaling={false}
        >
          SIM
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    justifyContent: "center",
  },
});
