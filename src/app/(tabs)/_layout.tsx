import { Tabs } from "expo-router/js-tabs";
import { useTranslation } from "react-i18next";
import { Easing } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import HeaderGlow from "@/components/HeaderGlow";
import SarryTabBar from "@/components/SarryTabBar";
import { fonts } from "@/theme";
import { useTheme } from "@/useTheme";

// The (tabs) folder: its brackets mean it's a GROUP. It doesn't change the
// addresses: (tabs)/customers.tsx is still "/customers".
// This layout puts a tab bar at the bottom of these screens:
//   Home · Utang · ⬤ Scan · Report · More
// like GCash's bar with the big QR button in the middle.
// The bar itself (with its animation and the Scan button) is drawn by
// src/components/SarryTabBar.tsx.

export default function TabsLayout() {
  const { colors, font, simpleMode } = useTheme();
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();

  return (
    <Tabs
      // Our own bar instead of the standard one
      tabBar={(props) => <SarryTabBar {...props} />}
      screenOptions={{
        // The header at the top of each tab: same look as the other screens
        headerStyle: { backgroundColor: colors.background },
        headerBackground: () => <HeaderGlow />, // the mint glow, like Home's top
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fonts.title, color: colors.text, fontSize: font(18) },
        sceneStyle: { backgroundColor: colors.background },
        // Switching tabs: the new page slides in a little from the side you
        // moved toward (Home → More: from the right) while it fades in.
        // 220 ms with a strong ease-out, so it starts at once and never
        // slows the switch. Off when the phone asks for less motion.
        animation: reduceMotion ? "none" : "shift",
        transitionSpec: {
          animation: "timing",
          config: { duration: 220, easing: Easing.bezier(0.23, 1, 0.32, 1) },
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Sarry",
          // Home draws its own header (logo + store name + 🔔 alerts)
          headerShown: false,
          tabBarLabel: t("tabs.home"),
        }}
      />
      <Tabs.Screen name="customers" options={{ title: t("tabs.utang") }} />
      {/* The middle: SarryTabBar draws the Scan button here instead of a tab */}
      <Tabs.Screen name="scan-tab" options={{ title: t("tabs.scan") }} />
      <Tabs.Screen
        name="today"
        options={{
          title: t("tabs.salesReport"),
          tabBarLabel: t("tabs.report"),
          // href: null hides a tab from the bar (Simple mode: no reports)
          href: simpleMode ? null : undefined,
        }}
      />
      <Tabs.Screen name="more" options={{ title: t("tabs.more") }} />
    </Tabs>
  );
}
