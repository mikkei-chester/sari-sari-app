import { Redirect } from "expo-router";

// The middle tab of the bar. Its round button (see (tabs)/_layout.tsx) opens
// Scan to sell directly, so this screen is normally never shown. If it ever
// is opened (e.g. by its address "/scan-tab"), it just goes to Scan to sell.
export default function ScanTab() {
  return <Redirect href="/sell" />;
}
