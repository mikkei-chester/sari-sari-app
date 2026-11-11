import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import Icon from "@/components/Icon";
import WalletBadge from "@/components/WalletBadge";
import { WalletBalance } from "@/db";
import { walletLowAt, walletName, walletsInOrder } from "@/services";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// What each wallet has now: one small tile per wallet (its own cartoon, the
// name, the amount). A wallet that's running low turns amber and says "low".
// Only wallets the owner has set. Tap anywhere = the wallets (GCash & load history).
// Used on the Report. (Home's money card keeps the one-line WalletLine.)
//   <WalletTiles balances={walletBalances} />
type WalletTilesProps = {
  balances: Record<string, WalletBalance>;
};

export default function WalletTiles(props: WalletTilesProps) {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();

  // Only the wallets that were set, in a fixed order
  const wallets = walletsInOrder(props.balances);
  if (wallets.length === 0) {
    return null;
  }

  return (
    <Pressable
      style={styles.card}
      onPress={() => router.push("/services")}
      accessibilityRole="link"
      accessibilityLabel={t("services.walletsNow")}
    >
      <View style={styles.titleRow}>
        <Text style={styles.title}>{t("services.walletsNow")}</Text>
        <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
      </View>
      <View style={styles.tiles}>
        {wallets.map((wallet) => {
          const balance = props.balances[wallet].balance;
          const low = balance < walletLowAt(wallet);
          return (
            <View key={wallet} style={[styles.tile, low ? styles.tileLow : null]}>
              <WalletBadge wallet={wallet} size={32} />
              <Text style={styles.name} numberOfLines={1}>
                {walletName(wallet, t("services.loadWallet"), props.balances[wallet].name)}
              </Text>
              <Text style={[styles.amount, low ? styles.amountLow : null]} numberOfLines={1} adjustsFontSizeToFit>
                {formatPeso(balance)}
              </Text>
              {/* "low" is written, not only colored */}
              {low ? <Text style={styles.lowTag}>{t("services.walletLowTag")}</Text> : null}
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    card: {
      padding: 12,
      marginBottom: 12,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    title: {
      fontSize: font(13),
      fontFamily: fonts.label,
      color: colors.textSoft,
    },
    // Up to 3 tiles a row; 1 or 2 tiles stretch to fill the row
    tiles: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    tile: {
      flexGrow: 1,
      flexBasis: "30%",
      gap: 2,
      padding: 10,
      borderRadius: radius.medium,
      backgroundColor: colors.greyBg,
    },
    tileLow: {
      backgroundColor: colors.yellowBg,
    },
    name: {
      marginTop: 4,
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textSoft,
    },
    amount: {
      fontSize: font(15),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
    },
    amountLow: {
      color: colors.orange,
    },
    lowTag: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.orange,
    },
  });
}
