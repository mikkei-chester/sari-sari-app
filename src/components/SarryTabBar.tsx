import { router } from "expo-router";
import { BottomTabBarProps } from "expo-router/js-tabs";
import { LinearGradient } from "expo-linear-gradient";
import { ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import Animated, { SharedValue, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Gradient from "@/components/Gradient";
import PressableScale from "@/components/PressableScale";
import SarryIcon from "@/components/SarryIcon";
import TabItem from "@/components/TabItem";
import { keyTap } from "@/feedback";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { easeOutStrong } from "@/motion";
import { cardShadow, fonts } from "@/theme";
import { setTourTarget } from "@/tour";
import { Theme, useStyles, useTheme } from "@/useTheme";

// Sarry's bottom bar:   Home · Utang · ⬤ Scan · Report · More
// (tabs)/_layout.tsx gives it to the tabs with `tabBar={...}`, so we draw the
// whole bar ourselves. That's what lets it animate between tabs.
//
// What happens when you switch tabs ("color-sweep", picked in the Motion lab):
//   1. you feel a light tick (keyTap)
//   2. a soft green pill glides to the new tab; the icon and label light up
//      in color exactly where the pill passes (even halfway), the old one
//      goes grey behind it
//   3. the new tab's icon dips and pops back once (TabItem's pop)
//   4. the page itself slides in a little from the side you moved toward
//      (`animation: "shift"` in _layout.tsx)
// The bar never leaves the screen, so all of it plays where you can see it.

// Each tab's cartoon icon, by its file name in src/app/(tabs)/
const ICONS: Record<string, CartoonIconName> = {
  index: "home",
  customers: "utang",
  today: "report",
  more: "more",
};
const SCAN_ROUTE = "scan-tab";

// BottomTabBarProps: what the tab navigator hands its bar:
//   state.routes = the tabs, state.index = the open one,
//   descriptors = each tab's options (label, hidden...), navigation = to switch
export default function SarryTabBar(props: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, font } = useTheme();
  const styles = useStyles(makeStyles);
  const keyboardOpen = useKeyboardOpen();
  const [width, setWidth] = useState(0);
  // The tabs' part of the bar (without the phone's own buttons under it)
  const height = 44 + font(20);

  // The tabs that show. A tab with `href: null` (Report in Simple mode) is
  // hidden by expo-router with display: "none", so we leave it out too.
  const routes = props.state.routes.filter((route) => {
    const itemStyle = StyleSheet.flatten(props.descriptors[route.key].options.tabBarItemStyle);
    return itemStyle?.display !== "none";
  });
  const openKey = props.state.routes[props.state.index].key;
  const slotWidth = width / routes.length;
  // Where the pill goes: the open tab's place in the bar
  let openSlot = routes.findIndex((route) => route.key === openKey);
  if (openSlot < 0) {
    openSlot = 0;
  }

  function labelOf(routeKey: string, routeName: string) {
    const options = props.descriptors[routeKey].options;
    if (typeof options.tabBarLabel === "string") {
      return options.tabBarLabel;
    }
    return options.title ?? routeName;
  }

  // The same steps the normal tab bar takes: tell the screen it was tapped
  // (a screen could stop it), then switch
  function press(route: (typeof routes)[number]) {
    const event = props.navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (route.key !== openKey && !event.defaultPrevented) {
      keyTap();
      props.navigation.navigate(route.name, route.params);
    }
  }

  // Android: the bar hides while typing, so it never sits on the keyboard
  if (keyboardOpen) {
    return null;
  }

  return (
    <View style={[styles.bar, { height: height + insets.bottom, paddingBottom: insets.bottom }]}>
      {/* The mint fade along the bar's top edge (the same glow as Home's top) */}
      <LinearGradient colors={[colors.glowTab, colors.card]} locations={[0, 0.7]} style={StyleSheet.absoluteFill} />

      <View style={{ height: height }} onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
        {/* 1. The tabs, all grey (the pill's window lights the open one) */}
        <View style={styles.row}>
          {routes.map((route) =>
            route.name === SCAN_ROUTE ? (
              <View key={route.key} style={styles.slot} />
            ) : (
              <TabItem
                key={route.key}
                item={{ key: route.key, label: labelOf(route.key, route.name), icon: ICONS[route.name] ?? "more" }}
                open={route.key === openKey}
                lit={false}
                lift={-2}
                zoom={1}
                onPress={() => press(route)}
              />
            )
          )}
        </View>

        {/* 2. The sliding pill with the lit tabs inside */}
        {width > 0 ? (
          <Animated.View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
            <SweepPill slot={openSlot} slotWidth={slotWidth} width={width} height={height}>
              {routes.map((route) =>
                route.name === SCAN_ROUTE ? (
                  <View key={route.key} style={styles.slot} />
                ) : (
                  <TabItem
                    key={route.key}
                    item={{ key: route.key, label: labelOf(route.key, route.name), icon: ICONS[route.name] ?? "more" }}
                    open={route.key === openKey}
                    lit
                    lift={-2}
                    zoom={1}
                    copy
                  />
                )
              )}
            </SweepPill>
          </Animated.View>
        ) : null}

        {/* 3. The Scan button on top of everything (the pill slides under it) */}
        <View style={styles.row} pointerEvents="box-none">
          {routes.map((route) =>
            route.name === SCAN_ROUTE ? (
              <ScanButton key={route.key} />
            ) : (
              <View key={route.key} style={styles.slot} pointerEvents="none" />
            )
          )}
        </View>
      </View>
    </View>
  );
}

// The pill-shaped window. It slides to the open tab; the row of lit tabs
// inside slides the other way by the same amount, so the lit tabs stay lined
// up with the grey ones and only the window moves (Emil Kowalski's tab trick).
type SweepPillProps = {
  slot: number;
  slotWidth: number;
  width: number;
  height: number;
  children: ReactNode;
};

// A number that SLIDES to `target` each time it changes (withTiming).
// The first time it's simply put there, so the pill doesn't slide in from 0.
function useSlide(target: number, durationMs: number): SharedValue<number> {
  const value = useSharedValue(target);
  useEffect(() => {
    value.value = withTiming(target, { duration: durationMs, easing: easeOutStrong });
  }, [target]);
  return value;
}

function SweepPill(props: SweepPillProps) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const x = useSlide(props.slot * props.slotWidth, 320);
  const windowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -x.value }] }));
  return (
    <Animated.View style={[styles.pill, { width: props.slotWidth, backgroundColor: colors.greenBg }, windowStyle]}>
      <Animated.View style={[styles.litRow, { width: props.width, height: props.height }, rowStyle]}>
        {props.children}
      </Animated.View>
    </Animated.View>
  );
}

// true while the keyboard is up
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const showing = Keyboard.addListener("keyboardDidShow", () => setOpen(true));
    const hiding = Keyboard.addListener("keyboardDidHide", () => setOpen(false));
    // Stop listening when the bar goes away
    return () => {
      showing.remove();
      hiding.remove();
    };
  }, []);
  return open;
}

// The big round button in the middle. It doesn't open a tab:
// it opens Scan to sell on top of everything, from any screen.
function ScanButton() {
  const { t } = useTranslation();
  const styles = useStyles(makeStyles);
  // A stop on the feature tour (src/tour.ts)
  const ref = useRef<View>(null);
  useEffect(() => setTourTarget("scan", ref), []);
  return (
    <View style={styles.scanWrap}>
      {/* The tour lights up the round button itself (it sticks out above its frame) */}
      <View ref={ref} collapsable={false}>
        <PressableScale
          soft
          style={styles.scanButton}
          onPress={() => router.push("/sell")}
          accessibilityLabel={t("tabs.scanToSell")}
        >
          {/* Sarry's cartoon scanner on a light disc (its green body would
              disappear straight on the green button) */}
          <Gradient tone="green" style={styles.scanGradient}>
            <View style={styles.scanDisc}>
              <SarryIcon name="scan" size={28} />
            </View>
          </Gradient>
        </PressableScale>
      </View>
      <Text style={styles.scanLabel}>{t("tabs.scan")}</Text>
    </View>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    bar: {
      backgroundColor: colors.card,
      ...cardShadow,
    },
    row: {
      ...StyleSheet.absoluteFill,
      flexDirection: "row",
    },
    slot: {
      flex: 1,
    },
    // 6 px from the top and bottom; the lit row inside is moved up 6 px so it
    // lines up exactly with the grey row
    pill: {
      position: "absolute",
      left: 0,
      top: 6,
      bottom: 6,
      borderRadius: 999,
      overflow: "hidden",
    },
    litRow: {
      position: "absolute",
      left: 0,
      top: -6,
      flexDirection: "row",
    },
    scanWrap: {
      flex: 1,
      alignItems: "center",
      paddingTop: 6, // same spot as in the old bar
    },
    scanButton: {
      width: 62,
      height: 62,
      borderRadius: 31,
      marginTop: -26, // sticks out above the bar, like GCash's QR button
      borderWidth: 4,
      borderColor: colors.background, // a ring that "cuts" it out of the bar
      backgroundColor: colors.green,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden", // keeps the gradient inside the circle
      // A green glow under it (Stitch: the center action hub)
      shadowColor: colors.green,
      shadowOpacity: 0.35,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 6 },
      elevation: 8,
    },
    scanGradient: {
      width: "100%",
      height: "100%",
      alignItems: "center",
      justifyContent: "center",
    },
    scanDisc: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    scanLabel: {
      fontSize: font(11),
      fontFamily: fonts.label,
      color: colors.green,
      marginTop: 2,
    },
  });
}
