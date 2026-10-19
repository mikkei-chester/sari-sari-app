import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";

import { setUpDatabase } from "@/db";
import { ThemeProvider, useTheme } from "@/useTheme";

// All the screens, with headers in the theme's colors. It's its own component
// because useTheme() only works INSIDE <ThemeProvider> (see RootLayout below).
function AppStack() {
  const { colors, font, mode } = useTheme();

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
          headerShadowVisible: false, // no line between header and screen
          headerTintColor: colors.green, // the back arrow
          headerTitleStyle: { fontWeight: "bold", color: colors.text, fontSize: font(18) },
        }}
      >
        {/* The 4 tab screens + the Scan button live in (tabs)/; the tab bar
            has its own headers, so the Stack doesn't show one for them */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="add" options={{ title: "Add Product" }} />
        <Stack.Screen name="low-stock" options={{ title: "Low Stock" }} />
        {/* The product screen sets its own title to the product's name */}
        <Stack.Screen name="product/[id]" options={{ title: "Product" }} />
        <Stack.Screen name="edit/[id]" options={{ title: "Edit Product" }} />
        <Stack.Screen name="removed" options={{ title: "Removed Products" }} />
        <Stack.Screen name="scan" options={{ title: "Scan" }} />
        <Stack.Screen name="sell" options={{ title: "Scan to Sell" }} />
        {/* The customer screen sets its own title to the customer's name */}
        <Stack.Screen name="customer/[id]" options={{ title: "Customer" }} />
        <Stack.Screen name="closings" options={{ title: "Closing History" }} />
        <Stack.Screen name="expenses" options={{ title: "Expenses" }} />
        <Stack.Screen name="pin" options={{ title: "Owner PIN" }} />
        <Stack.Screen name="insights" options={{ title: "Insights" }} />
        <Stack.Screen name="transactions" options={{ title: "Transactions" }} />
        <Stack.Screen name="payment-qr" options={{ title: "GCash / Maya QR" }} />
        <Stack.Screen name="essentials" options={{ title: "Essentials" }} />
        <Stack.Screen name="backup" options={{ title: "Backup & Restore" }} />
        <Stack.Screen name="settings" options={{ title: "Settings" }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  // SQLiteProvider opens the database file once, runs setUpDatabase,
  // and then lets every screen inside it use the database.
  // ThemeProvider (inside it, because it reads the saved theme from the
  // database) gives every screen the colors and text size.
  return (
    <SQLiteProvider databaseName="sari-sari.db" onInit={setUpDatabase}>
      <ThemeProvider>
        <AppStack />
      </ThemeProvider>
    </SQLiteProvider>
  );
}
