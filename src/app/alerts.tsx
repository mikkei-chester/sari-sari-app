import { Href, router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { AppAlert, getAlerts } from "@/alerts";
import Icon from "@/components/Icon";
import PressableScale from "@/components/PressableScale";
import { fonts, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";

// This file is the route "/alerts" (the 🔔 on Home): what needs attention
// now, worked out from the saved data (src/alerts.ts). Tap one to fix it.
export default function AlertsScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const [alerts, setAlerts] = useState<AppAlert[]>([]);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      async function load() {
        try {
          setAlerts(await getAlerts(db));
        } catch (error) {
          console.log("Couldn't load the alerts:", error);
        }
        setLoaded(true);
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
        return (
          <Animated.View entering={FadeInDown.delay(index * 50).duration(260)}>
            <PressableScale
              style={styles.card}
              // The routes in alerts.ts are real screens; Href = "an address Expo Router knows"
              onPress={() => router.push(item.route as Href)}
              accessibilityLabel={`${t(item.titleKey, item.params)}. ${t(item.messageKey, item.params)}`}
            >
              <View style={[styles.stripe, { backgroundColor: tone.color }]} />
              <View style={[styles.icon, { backgroundColor: tone.background }]}>
                <Icon name={item.icon} size={font(22)} color={tone.color} />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.title}>{t(item.titleKey, item.params)}</Text>
                <Text style={styles.message}>{t(item.messageKey, item.params)}</Text>
              </View>
              <Icon name="chevron-right" size={font(22)} color={colors.textMuted} />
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
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
      paddingLeft: 16,
      marginBottom: 10,
      borderRadius: radius.medium,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      overflow: "hidden",
    },
    stripe: {
      position: "absolute",
      left: 0,
      top: 0,
      bottom: 0,
      width: 4,
    },
    icon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontSize: font(15),
      fontFamily: fonts.label,
      color: colors.text,
    },
    message: {
      fontSize: font(12),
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
