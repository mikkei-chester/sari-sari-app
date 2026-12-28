import { Href, router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { listFade } from "@/motion";
import { useRemembered } from "@/peek";

import { AppAlert, getAlerts } from "@/alerts";
import Icon, { MIconName } from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import PressableScale from "@/components/PressableScale";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/alerts" (the 🔔 on Home): what needs attention
// now, worked out from the saved data (src/alerts.ts). Tap one to fix it.
// Each alert's old icon → Sarry's cartoon icon (the rest keep the old one)
const ALERT_CARTOON: Partial<Record<MIconName, CartoonIconName>> = {
  "remove-shopping-cart": "low-stock", // sold out
  warning: "low-stock", // running low
  "menu-book": "utang", // utang overdue
  event: "calendar", // a promise to pay
  inventory: "restock", // bought, not in stock yet
  "cloud-upload": "backup",
  "lock-clock": "close-day", // the day isn't closed
};

export default function AlertsScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  // The alerts as last seen (null = first open since the app started, still
  // reading), so the page never slides in empty
  const memory = useRemembered<AppAlert[]>("alerts");
  const alerts = memory.data ?? []; // ?? = "if null, use this instead"
  const loaded = memory.data !== null;

  useFocusEffect(
    useCallback(() => {
      async function load() {
        try {
          memory.remember(await getAlerts(db));
        } catch (error) {
          console.log("Couldn't load the alerts:", error);
          memory.remember([]); // show the screen anyway
        }
      }
      load();
    }, [])
  );

  // The pale + strong color of each kind of alert
  function toneOf(alert: AppAlert): { background: string; color: string } {
    if (alert.tone === "red") return { background: colors.redBg, color: colors.red };
    if (alert.tone === "orange") return { background: colors.yellowBg, color: colors.orange };
    if (alert.tone === "purple") return { background: colors.purpleBg, color: colors.purple };
    if (alert.tone === "blue") return { background: colors.blueBg, color: colors.blue };
    return { background: colors.greenBg, color: colors.green };
  }

  if (!loaded) {
    return null;
  }

  return (
    <FlatList
      data={alerts}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      ListEmptyComponent={
        // Nothing to do: a happy green check
        <View style={styles.allGood}>
          <View style={styles.allGoodCircle}>
            <Icon name="check-circle" size={font(44)} color={colors.green} />
          </View>
          <Text style={styles.allGoodTitle}>{t("alerts.allGood")}</Text>
          <Text style={styles.allGoodText}>{t("alerts.allGoodMessage")}</Text>
        </View>
      }
      renderItem={({ item, index }) => {
        const tone = toneOf(item);
        // All the alerts sit in ONE box: round corners on the first and last
        // row only, a thin line between rows
        const isFirst = index === 0;
        const isLast = index === alerts.length - 1;
        return (
          <Animated.View
            entering={listFade(index)}
            style={[styles.boxPart, isFirst ? styles.boxTop : null, isLast ? styles.boxBottom : null]}
          >
            <PressableScale
              style={[styles.row, isLast ? null : styles.rowLine]}
              // The routes in alerts.ts are real screens; Href = "an address Expo Router knows"
              onPress={() => router.push(item.route as Href)}
              accessibilityLabel={`${t(item.titleKey, item.params)}. ${t(item.messageKey, item.params)}`}
            >
              <View style={[styles.icon, { backgroundColor: tone.background }]}>
                {ALERT_CARTOON[item.icon] !== undefined ? (
                  <SarryIcon name={ALERT_CARTOON[item.icon]!} size={font(24)} />
                ) : (
                  <Icon name={item.icon} size={font(18)} color={tone.color} />
                )}
              </View>
              <View style={styles.flex1}>
                <Text style={styles.title}>{t(item.titleKey, item.params)}</Text>
                <Text style={styles.message}>{t(item.messageKey, item.params)}</Text>
              </View>
              <Icon name="chevron-right" size={font(20)} color={colors.textMuted} />
            </PressableScale>
          </Animated.View>
        );
      }}
    />
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    content: {
      padding: 14,
      paddingBottom: 32,
      flexGrow: 1,
    },
    flex1: {
      flex: 1,
    },
    // The one box: each row is a slice of it
    boxPart: {
      backgroundColor: colors.card,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
    },
    boxTop: {
      borderTopWidth: 1,
      borderTopLeftRadius: radius.large,
      borderTopRightRadius: radius.large,
    },
    boxBottom: {
      borderBottomWidth: 1,
      borderBottomLeftRadius: radius.large,
      borderBottomRightRadius: radius.large,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 10,
    },
    rowLine: {
      borderBottomWidth: 1,
      borderBottomColor: colors.divider,
    },
    icon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontSize: font(14),
      fontFamily: fonts.label,
      color: colors.text,
    },
    message: {
      fontSize: font(11),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 2,
    },
    allGood: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 60,
    },
    allGoodCircle: {
      width: 88,
      height: 88,
      borderRadius: 44,
      backgroundColor: colors.greenBg,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 14,
    },
    allGoodTitle: {
      fontSize: font(18),
      fontFamily: fonts.title,
      color: colors.text,
    },
    allGoodText: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 4,
    },
  });
}
