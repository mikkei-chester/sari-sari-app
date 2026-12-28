---
date: 2026-11-18
type: audit
---
# Status check 2026-11-18

Mikkei asked "are these all fixed?". Read-only audit (3 agents + the vault), no code changed.
Lock screen directions: artifact https://claude.ai/artifact/2VN7pEbeX6rBD8EKxDgs8f (A = one Sarry, keypad low; B = green top). Waiting for the pick ([[Conversations]] row 12).

| Item | Status |
|---|---|
| Animations | Mostly. No springs. Off-standard: Home/Monthly 260 ms `FadeInDown`, Welcome 250 ms; PinGate / AppLock / security popup use native `fade` (~300 ms) |
| Optimistic updates | Selling + favorite + shopping tick + Add/Edit yes. NOT: Undo, Restock, Bayad / Add utang, Add expense |
| Safe transitions | Mostly. Gaps: only `sell` / `sellPack` use the transaction queue (`undoSale`, `restock`, `saveReceipt`, ... don't); no double-tap guard on `router.push`; Add expense can save twice; Bayad = 2 writes outside a transaction |
| APK size | Config done (arm64 only, R8, shrink). Not measured: needs the next EAS build. `react-native-web` / `react-dom` removable (tiny gain). `react-native-vision-camera-worklets` maybe unused (check docs). `expo-glass-effect` etc. come with expo-router |
| Lock screen look | Not built. 2 directions in the artifact |
| Hierarchy | Report: Close the day is 11th. Insights: no hero, 7 equal cards. Monthly: Sales shown twice |
| Quick tools | Home tools reordered 2026-11-18, not phone-tested. Customizable = idea |
| Default settings | Doesn't exist. Safe keys listed below |
| BIR disclaimers | Mostly. About text lacks "BIR-accredited POS / CAS"; `receipts.total` "TOTAL"; "receipt" in the GCash reference hint |
| Padding / spacing | Scale only in DESIGN.md, not in `theme.ts`; screens pad 12 (Report, Monthly, Insights) vs 14 (Home); 5 card looks on Report |
| Cards | Insights proposal: green hero (next 7 days), Running out, "When people buy" (days + hours), "What earns" (tubo + category), Slow movers folded |

## Reset settings: which keys
- Safe: theme, text_size, language, simple_mode, sarry_on, scan_sound, scanner_facing, hide_money, home_*, widget_show_names, snap_details / hands_free / sells_itself / tuning; reminders (then `planReminders`).
- Ask first: daily_goal, shopping_budget, auto_backup, hide_in_recents.
- Never: store_name, setup_done, QR codes, lock / PIN, backup times, closed days, streak, celebrated_*, tour, add_draft, counter_mode.

## Other finds
- Hardcoded English: Insights "sold" / "left", Report close row + details + links, `edit/[id].tsx` "Product not found."
- Insights List pill ~38 px tall (under 48).
- Product screen: 5 reads one after another (tiles pop in); customer screen 2.
- `HowPaid` (Monthly) copy of Report's flow bar.
- Tagalog / Bisaya files empty.
- Phase 6 note still says v7a is built (out of date).
