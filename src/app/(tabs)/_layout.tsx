import { Tabs } from "expo-router/js-tabs";
import { useTranslation } from "react-i18next";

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
        // Switching tabs: at once. A fade showed both pages on top of each
        // other, or a faded empty page while a big one was still being made.
        // The tab bar's own color sweep is the movement.
        animation: "none",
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
