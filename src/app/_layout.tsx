import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";

import { setUpDatabase } from "@/db";

export default function RootLayout() {
  // SQLiteProvider opens the database file once, runs setUpDatabase,
  // and then lets every screen inside it use the database.
  return (
    <SQLiteProvider databaseName="sari-sari.db" onInit={setUpDatabase}>
      {/* Stack = screens pile on top of each other, with a back button */}
      <Stack>
        <Stack.Screen name="index" options={{ title: "Inventory" }} />
        <Stack.Screen name="add" options={{ title: "Add Product" }} />
        <Stack.Screen name="low-stock" options={{ title: "Low Stock" }} />
        {/* The product screen sets its own title to the product's name */}
        <Stack.Screen name="product/[id]" options={{ title: "Product" }} />
        <Stack.Screen name="edit/[id]" options={{ title: "Edit Product" }} />
        <Stack.Screen name="removed" options={{ title: "Removed Products" }} />
        <Stack.Screen name="scan" options={{ title: "Scan" }} />
        <Stack.Screen name="sell" options={{ title: "Scan to Sell" }} />
        <Stack.Screen name="customers" options={{ title: "Utang · Customers" }} />
        {/* The customer screen sets its own title to the customer's name */}
        <Stack.Screen name="customer/[id]" options={{ title: "Customer" }} />
        <Stack.Screen name="today" options={{ title: "Sales Report" }} />
        <Stack.Screen name="closings" options={{ title: "Closing History" }} />
        <Stack.Screen name="expenses" options={{ title: "Expenses" }} />
        <Stack.Screen name="pin" options={{ title: "Owner PIN" }} />
      </Stack>
    </SQLiteProvider>
  );
}
