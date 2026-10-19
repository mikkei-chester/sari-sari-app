import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";

import { setUpDatabase } from "@/db";
import { colors } from "@/theme";

export default function RootLayout() {
  // SQLiteProvider opens the database file once, runs setUpDatabase,
  // and then lets every screen inside it use the database.
  return (
    <SQLiteProvider databaseName="sari-sari.db" onInit={setUpDatabase}>
      {/* Stack = screens pile on top of each other, with a back button.
          screenOptions = settings for EVERY screen: soft background, a clean
          header in the same color (no line under it), green back arrow. */}
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerStyle: { backgroundColor: colors.background },
          headerShadowVisible: false, // no line between header and screen
          headerTintColor: colors.green, // the back arrow
          headerTitleStyle: { fontWeight: "bold", color: colors.text },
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
      </Stack>
    </SQLiteProvider>
  );
}
