import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, Share, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import SarryIcon from "@/components/SarryIcon";
import PressableScale from "@/components/PressableScale";
import Sheet from "@/components/Sheet";
import { copyTripToList, getShoppingTripItems, getShoppingTrips, ShoppingTrip, ShoppingTripItem } from "@/db";
import { dayAndTime } from "@/dates";
import { cardShadow, fonts, formatPeso, radius } from "@/theme";
import { Theme, useStyles, useTheme } from "@/useTheme";
import { sarryAlert, sarryError } from "@/dialog";
import { listFade, stackIn } from "@/motion";
import { useRemembered } from "@/peek";

// This file is the route "/shopping-trips" (Shopping list → Past trips):
// every finished trip to the supplier, newest first. Tap one to see what
// was bought and for how much, or share it.
export default function ShoppingTripsScreen() {
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();
  const db = useSQLiteContext();

  // The trips as last seen (null = first open since the app started, still
  // reading), so the page never slides in empty
  const memory = useRemembered<ShoppingTrip[]>("shopping-trips");
  const trips = memory.data ?? []; // ?? = "if null, use this instead"
  const loaded = memory.data !== null;
  // The open trip (null = sheet closed) and what was bought on it
  const [open, setOpen] = useState<ShoppingTrip | null>(null);
  const [items, setItems] = useState<ShoppingTripItem[]>([]);

  async function load() {
    try {
      memory.remember(await getShoppingTrips(db));
    } catch (error) {
      console.log("Couldn't load shopping trips:", error);
      memory.remember([]); // show the screen anyway
    }
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function openTrip(trip: ShoppingTrip) {
    try {
      setItems(await getShoppingTripItems(db, trip.id));
      setOpen(trip);
    } catch (error) {
      sarryError(error);
    }
  }

  // Copy this trip onto the shopping list, then offer to go there
  async function buyAgain() {
    if (open === null) {
      return;
    }
    try {
      const result = await copyTripToList(db, open.id);
      setOpen(null);
      let message = t("trips.addedToList", { count: result.added });
      if (result.skipped > 0) {
        message = message + "\n" + t("trips.alreadyOnList", { count: result.skipped });
      }
      sarryAlert(t("trips.buyAgainDone"), message, [
        { text: t("shopping.stay"), style: "cancel" },
        // navigate: back to the list if it's already open behind, else open it
        { text: t("trips.goToList"), onPress: () => router.navigate("/shopping-list") },
      ]);
    } catch (error) {
      sarryError(error);
    }
  }

  async function shareTrip() {
    if (open === null) {
      return;
    }
    const lines = items.map((item) => {
      const amount = item.price !== null ? `  ${formatPeso(item.price * item.quantity)}` : "";
      return `${item.quantity} × ${item.name}${amount}`;
    });
    const message =
      `${t("trips.shareTitle", { date: dayAndTime(open.at) })}\n\n` +
      `${lines.join("\n")}\n\n${t("trips.total")}: ${formatPeso(open.total)}`;
    try {
      await Share.share({ message: message });
    } catch (error) {
      sarryError(error);
    }
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={trips}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          trips.length > 0 ? (
            <Animated.View entering={stackIn(0)}>
              <Text style={styles.summary}>{t("trips.count", { count: trips.length })}</Text>
            </Animated.View>
          ) : null
        }
        // "No trips yet" only once we know (never during the first read)
        ListEmptyComponent={
          loaded ? (
            <EmptyState mascot="shopping" icon="cart-outline" title={t("trips.empty")} message={t("trips.emptyMessage")} />
          ) : null
        }
        renderItem={({ item, index }) => (
          // Stack in: the rows follow the count line
          <Animated.View entering={listFade(index + 1)}>
          <PressableScale
            style={styles.row}
            onPress={() => openTrip(item)}
            accessibilityRole="button"
          >
            <View style={styles.icon}>
              <SarryIcon name="shopping-list" size={font(26)} />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.title}>{dayAndTime(item.at)}</Text>
              <Text style={styles.sub} numberOfLines={1}>
                {t("trips.items", { count: item.items })}
                {item.noPrice > 0 ? ` · ${t("trips.noPrice", { count: item.noPrice })}` : ""}
              </Text>
            </View>
            <Text style={styles.amount}>{formatPeso(item.total)}</Text>
          </PressableScale>
          </Animated.View>
        )}
      />

      {/* One trip */}
      <Sheet visible={open !== null} title={open !== null ? dayAndTime(open.at) : ""} onClose={() => setOpen(null)}>
        {open !== null ? (
          <View>
            {items.map((item, index) => (
              <View key={index} style={styles.line}>
                <Text style={[styles.lineName, styles.flex1]} numberOfLines={2}>
                  {item.quantity} × {item.name}
                </Text>
                <Text style={styles.lineAmount}>
                  {item.price !== null ? formatPeso(item.price * item.quantity) : "—"}
                </Text>
              </View>
            ))}
            <View style={[styles.line, styles.totalLine]}>
              <Text style={[styles.totalText, styles.flex1]}>{t("trips.total")}</Text>
              <Text style={styles.totalText}>{formatPeso(open.total)}</Text>
            </View>
            <Button
              title={t("trips.buyAgain")}
              mIcon="replay"
              color="green"
              style={styles.gapTop}
              onPress={buyAgain}
            />
            <Button title={t("trips.share")} mIcon="share" color="blue" outline style={styles.gapSmall} onPress={shareTrip} />
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    screen: {
      flex: 1,
    },
    content: {
      padding: 14,
      paddingBottom: 32,
    },
    flex1: {
      flex: 1,
    },
    gapTop: {
      marginTop: 16,
    },
    gapSmall: {
      marginTop: 8,
    },
    summary: {
      fontSize: font(13),
      fontFamily: fonts.body,
      color: colors.textSoft,
      marginBottom: 8,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      marginBottom: 8,
      borderRadius: radius.medium,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    icon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.yellowBg,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontSize: font(15),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    sub: {
      fontSize: font(12),
      fontFamily: fonts.body,
      color: colors.textMuted,
      marginTop: 2,
    },
    amount: {
      fontSize: font(16),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
    },
    line: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 6,
    },
    lineName: {
      fontSize: font(14),
      fontFamily: fonts.body,
      color: colors.text,
    },
    lineAmount: {
      fontSize: font(14),
      fontFamily: fonts.bodySemibold,
      color: colors.text,
    },
    totalLine: {
      marginTop: 6,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    totalText: {
      fontSize: font(18),
      fontFamily: fonts.money,
      fontVariant: ["tabular-nums"], // equal-width digits: amounts line up
      color: colors.text,
    },
  });
}
