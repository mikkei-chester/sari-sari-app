import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  useFonts,
} from "@expo-google-fonts/inter";
import { PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold } from "@expo-google-fonts/plus-jakarta-sans";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { ReactNode } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AppLockProvider, useAppLock } from "@/components/AppLock";
import CounterMode from "@/components/CounterMode";
import Celebration from "@/components/Celebration";
import DialogHost from "@/components/DialogHost";
import HeaderGlow from "@/components/HeaderGlow";
import NotificationTaps from "@/components/NotificationTaps";
import PriceAskHost from "@/components/PriceAskHost";
import WidgetRefresh from "@/components/WidgetRefresh";
import Opening from "@/components/Opening";
import TourHost from "@/components/TourHost";
import UndoToast from "@/components/UndoToast";
import { setUpDatabase } from "@/db";
// Importing this file starts i18next (the translations) once, for the whole app
import "@/i18n";
import { installErrorLog } from "@/errorLog";
import { MAX_CONTENT_WIDTH } from "@/screenSize";
import { fonts } from "@/theme";
import { ThemeProvider, useTheme } from "@/useTheme";

// All the screens, with headers in the theme's colors. It's its own component
// because useTheme() only works INSIDE <ThemeProvider> (see RootLayout below).
function AppStack() {
  const { colors, font, mode } = useTheme();
  // t("titles.settings") → the title in the chosen language
  const { t } = useTranslation();
  const { counterMode } = useAppLock();

  // Counter Mode: the app is ONLY the counter screen (no tabs, no menus)
  if (counterMode) {
    return (
      <>
        <StatusBar style={mode === "dark" ? "light" : "dark"} />
        <CounterMode />
      </>
    );
  }

  return (
    <>
      {/* The phone's top bar (clock, battery): dark icons on light, light on dark */}
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      {/* Stack = screens pile on top of each other, with a back button.
          screenOptions = settings for EVERY screen: soft background, a clean
          header in the same color (no line under it), green back arrow. */}
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerStyle: { backgroundColor: colors.background },
          headerBackground: () => <HeaderGlow />, // the mint glow, like Home's top
          headerShadowVisible: false, // no line between header and screen
          headerTintColor: colors.green, // the back arrow
          headerTitleStyle: { fontFamily: fonts.title, color: colors.text, fontSize: font(18) },
          // New pages slide in from the right and slide back out: a feeling of
          // going forward and back (Android's default is a plain fade-up)
          animation: "slide_from_right",
        }}
      >
        {/* The 4 tab screens + the Scan button live in (tabs)/; the tab bar
            has its own headers, so the Stack doesn't show one for them */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="add" options={{ title: t("titles.addProduct") }} />
        <Stack.Screen name="low-stock" options={{ title: t("titles.lowStock") }} />
        <Stack.Screen name="labels" options={{ title: t("titles.labels") }} />
        {/* The product screen sets its own title to the product's name */}
        <Stack.Screen name="product/[id]" options={{ title: t("titles.product") }} />
        <Stack.Screen name="edit/[id]" options={{ title: t("titles.editProduct") }} />
        <Stack.Screen name="removed" options={{ title: t("titles.removed") }} />
        <Stack.Screen name="scan" options={{ title: t("titles.scan") }} />
        <Stack.Screen name="sell" options={{ title: t("titles.scanToSell") }} />
        {/* The customer screen sets its own title to the customer's name */}
        <Stack.Screen name="customer/[id]" options={{ title: t("titles.customer") }} />
        <Stack.Screen name="closings" options={{ title: t("titles.closings") }} />
        <Stack.Screen name="expenses" options={{ title: t("titles.expenses") }} />
        <Stack.Screen name="services" options={{ title: t("titles.services") }} />
        <Stack.Screen name="insights" options={{ title: t("titles.insights") }} />
        <Stack.Screen name="monthly" options={{ title: t("titles.monthly") }} />
        <Stack.Screen name="transactions" options={{ title: t("titles.transactions") }} />
        <Stack.Screen name="payment-qr" options={{ title: t("titles.paymentQr") }} />
        <Stack.Screen name="snap-test" options={{ title: t("titles.snapTest") }} />
        <Stack.Screen name="error-log" options={{ title: t("titles.errorLog") }} />
        <Stack.Screen name="speed-test" options={{ title: t("titles.speedTest") }} />
        <Stack.Screen name="learn" options={{ title: t("titles.learn") }} />
        <Stack.Screen name="help" options={{ title: t("titles.help") }} />
        <Stack.Screen name="essentials" options={{ title: t("titles.essentials") }} />
        <Stack.Screen name="backup" options={{ title: t("titles.backup") }} />
        <Stack.Screen name="settings" options={{ title: t("titles.settings") }} />
        <Stack.Screen name="security" options={{ title: t("titles.security") }} />
        <Stack.Screen name="snap-settings" options={{ title: t("titles.snapSettings") }} />
        <Stack.Screen name="snap-checkup" options={{ title: t("titles.snapCheckup") }} />
        <Stack.Screen name="train-snap" options={{ title: t("titles.trainSnap") }} />
        <Stack.Screen name="catalogue" options={{ title: t("titles.catalogue") }} />
        <Stack.Screen name="shopping-list" options={{ title: t("titles.shopping") }} />
        <Stack.Screen name="alerts" options={{ title: t("titles.alerts") }} />
        <Stack.Screen name="receipts" options={{ title: t("titles.receipts") }} />
        <Stack.Screen name="streak" options={{ title: t("titles.streak") }} />
        <Stack.Screen name="shopping-trips" options={{ title: t("titles.shoppingTrips") }} />
        {/* First-time setup: its own full screen (no header, Skip on top) */}
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

// On a wide screen (tablet, unfolded phone) the app stays phone-shaped in the
// middle (src/screenSize.ts). On a phone this changes nothing.
function PhoneWidth(props: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wide, { backgroundColor: colors.background }]}>
      <View style={styles.phone}>{props.children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wide: {
    flex: 1,
    alignItems: "center",
  },
  phone: {
    flex: 1,
    width: "100%",
    maxWidth: MAX_CONTENT_WIDTH,
  },
});

// Keep Android's still splash screen up until the animated opening is drawn
// (Opening.tsx hides it), so there's no white flash while fonts load.
// Called once, when this file loads.
SplashScreen.preventAutoHideAsync().catch(() => {});

// Start writing problems down (More → Error log) before anything else runs
installErrorLog();

export default function RootLayout() {
  // Load the fonts (files inside the two @expo-google-fonts packages).
  // useFonts gives back true once they're ready; until then show nothing
  // (a split second at start), so no screen draws with the wrong font.
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  if (!fontsLoaded) {
    return null;
  }

  // SQLiteProvider opens the database file once, runs setUpDatabase,
  // and then lets every screen inside it use the database.
  // ThemeProvider (inside it, because it reads the saved theme from the
  // database) gives every screen the colors and text size.
  // AppLockProvider shows the lock screen and knows about Counter Mode.
  // GestureHandlerRootView: lets swipes work (SwipeRow). It must wrap the whole app.
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SQLiteProvider databaseName="sari-sari.db" onInit={setUpDatabase}>
        <ThemeProvider>
          {/* The app lock + Counter Mode (needs the theme for its own screen) */}
          <AppLockProvider>
            <PhoneWidth>
              <AppStack />
            </PhoneWidth>
            {/* The animated opening, on top while the app starts */}
            <Opening />
            {/* Sarry's celebrations (first sale, milestones, goal) */}
            <Celebration />
            {/* A tapped reminder opens its screen */}
            <NotificationTaps />
            {/* Keeps the home screen widget fresh (Android builds with the widget) */}
            <WidgetRefresh />
            {/* Sarry's popups (sarryAlert), instead of Android's grey boxes */}
            {/* The feature tour, over the whole app (Home asks for it) */}
            <TourHost />
            <PriceAskHost />
            <DialogHost />
            {/* "Deleted: … · UNDO" after a delete (showUndo) */}
            <UndoToast />
          </AppLockProvider>
        </ThemeProvider>
      </SQLiteProvider>
    </GestureHandlerRootView>
  );
}
