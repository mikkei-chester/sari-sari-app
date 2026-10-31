import { router } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { ReactNode, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { ColorValue, GestureResponderEvent, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Gradient from "@/components/Gradient";
import HeaderGlow from "@/components/HeaderGlow";
import PressableScale from "@/components/PressableScale";
import SarryIcon from "@/components/SarryIcon";
import { CartoonIconName } from "@/icons/cartoonIcons";
import { cardShadow, fonts } from "@/theme";
import { setTourTarget } from "@/tour";
import { Theme, useStyles, useTheme } from "@/useTheme";

// The (tabs) folder: its brackets mean it's a GROUP. It doesn't change the
// addresses: (tabs)/customers.tsx is still "/customers".
// This layout puts a tab bar at the bottom of these screens:
//   Home · Utang · ⬤ Scan · Report · More
// like GCash's bar with the big QR button in the middle.

// The icon for a normal tab: a filled Material icon (Stitch design).
// The chosen tab is green, the others grey (Tabs gives the right color).
// Sarry's cartoon icon: full color on the chosen tab, grey on the others
function tabIcon(name: CartoonIconName) {
  // Tabs calls this with `focused` (is this tab open?) and the color to use.
  // ColorValue = React Native's type for "any color" (not only text like "#fff")
  return (props: { focused: boolean; color: ColorValue }) => <SarryIcon name={name} size={28} off={!props.focused} />;
}

// Home, Utang, Report, More: the same soft press as the rest of the app,
// instead of the tab bar's own. These are the parts of what the bar gives it
// that matter here.
type TabButtonProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: (event: GestureResponderEvent) => void;
  "aria-label"?: string;
  "aria-selected"?: boolean;
};

function TabButton(props: TabButtonProps) {
  return (
    <PressableScale
      soft
      style={props.style}
      onPress={props.onPress}
      accessibilityRole="tab"
      accessibilityLabel={props["aria-label"]}
      selected={props["aria-selected"] === true}
    >
      {props.children}
    </PressableScale>
  );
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

export default function TabsLayout() {
  // The "safe area": how much of the screen the phone itself uses.
  // insets.bottom = the height of Android's own bottom bar (◁ ○ □ buttons
  // or the gesture line). 0 on phones without one.
  const insets = useSafeAreaInsets();
  const { colors, font, simpleMode } = useTheme();
  const styles = useStyles(makeStyles);
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        // The header at the top of each tab: same look as the other screens
        headerStyle: { backgroundColor: colors.background },
        headerBackground: () => <HeaderGlow />, // the mint glow, like Home's top
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fonts.title, color: colors.text, fontSize: font(18) },
        sceneStyle: { backgroundColor: colors.background },
        // The bar itself
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.textMuted,
        // Our bar + the phone's bottom bar, so the ◁ ○ □ buttons never cover our tabs
        tabBarStyle: [
          styles.tabBar,
          // 64 at normal text; taller with bigger text, so the labels are never squeezed
          { height: 44 + font(20) + insets.bottom, paddingBottom: 8 + insets.bottom },
        ],
        // The mint fade along the bar's top edge (the same glow as Home's top)
        tabBarBackground: () => (
          <LinearGradient colors={[colors.glowTab, colors.card]} locations={[0, 0.7]} style={StyleSheet.absoluteFill} />
        ),
        tabBarLabelStyle: styles.tabLabel,
        tabBarHideOnKeyboard: true, // the bar hides while typing (Android)
        tabBarButton: (props) => <TabButton {...props} />,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Sarry",
          // Home draws its own header (logo + store name + 🔔 alerts)
          headerShown: false,
          tabBarLabel: t("tabs.home"),
          tabBarIcon: tabIcon("home"),
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{ title: t("tabs.utang"), tabBarIcon: tabIcon("utang") }}
      />
      {/* The middle: our own button instead of a normal tab */}
      <Tabs.Screen
        name="scan-tab"
        options={{ title: t("tabs.scan"), tabBarButton: () => <ScanButton /> }}
      />
      <Tabs.Screen
        name="today"
        options={{
          title: t("tabs.salesReport"),
          tabBarLabel: t("tabs.report"),
          tabBarIcon: tabIcon("report"),
          // href: null hides a tab from the bar (Simple mode: no reports)
          href: simpleMode ? null : undefined,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{ title: t("tabs.more"), tabBarIcon: tabIcon("more") }}
      />
    </Tabs>
  );
}

function makeStyles({ colors, font }: Theme) {
  return StyleSheet.create({
    tabBar: {
      // height and paddingBottom are set above, with the safe area added
      paddingTop: 6,
      borderTopWidth: 0,
      backgroundColor: colors.card,
      ...cardShadow,
    },
    tabLabel: {
      fontSize: font(11),
      fontFamily: fonts.label,
    },
    scanWrap: {
      flex: 1,
      alignItems: "center",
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
