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
      </Stack>
    </SQLiteProvider>
  );
}
