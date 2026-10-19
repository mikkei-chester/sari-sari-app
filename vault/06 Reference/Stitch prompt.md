---
updated: 2026-10-20
---
# Stitch prompt

The prompt Mikkei pastes into Google Stitch to make mockups for [[Look - Direction A Clean and light]]. What comes back goes into [[Design References]].

```text
Design a clean, light Android mobile app called "Sarry", an inventory and point-of-sale app for a small Philippine sari-sari (neighborhood convenience) store. Users are the owner and their parents (ages 18–50), sharing one phone at the counter, often one-handed. It must feel calm, simple and trustworthy, like a modern banking app (GCash-level polish), NOT busy.

STYLE ("Clean & light")
- Brand color: green #1B7F4B (main actions, money in). Accent: warm yellow #F6B93B (small highlights only). Purple #7B3FB8 = utang (credit). Red #D93636 = low stock / errors. Blue #1E6FD9 = secondary actions.
- Background: warm off-white #F8F5EF. Cards: white, 16–18px corner radius, very soft shadow, generous padding (16px). Lots of white space.
- Typography: one clean sans-serif (e.g. Inter or Plus Jakarta Sans). Regular weight for most text; bold ONLY for peso amounts and screen titles. Body 15–16px, labels 13px. Peso amounts big and bold, formatted like ₱1,234.50.
- Icons: FILLED (solid) rounded icons, sitting inside soft tinted rounded-square tiles (e.g. pale green tile + green icon). Not thin outline icons.
- Small pill badges for status ("5 left" green, "2 left" red, "loose" grey, "30+ days" red).
- Every tap target at least 48px. Icons in the main grid have a short text label under them.
- Bottom tab bar: Home · Utang · [big round green Scan button in the middle, raised, like GCash's QR button] · Report · More.
- Also show a DARK MODE version of the Home screen: dark grey background #1B1E1D, cards #262A28, same green (slightly brighter #2FA067). Not pure black.

SCREENS (portrait phone, 360×800)
1. Home:
   - Top: small "Sarry" logo (the S is a green price tag) on the left.
   - A search bar "Search products…" with a round green scan button INSIDE it on the right.
   - A green balance card like GCash: "Today · Tuesday, Oct 20", a small "Hide" eye button, label "Cash in the drawer", big amount ₱1,250.00; under a thin divider: "Sales ₱1,480.00" and "Items sold 37".
   - One big green button "Scan to sell" (the main action).
   - A white card with 6 quick actions in a 3×2 grid: Add, Restock, Utang, Expenses, Low stock (4), Report.
   - "Quick sell" row: small horizontal product cards (photo, name, price).
   - "Products" section: filter chips (All 11, Low 4, Loose 1) then compact product rows: small square photo or first-letter tile, name (one line), price + stock badge, a small round outlined "+" (restock) and a green "Sell" button on the right.
2. Utang (credit) list: purple summary card "Utang outside ₱1,042.00 · 6 people owe the store · ⚠ 2 owed for more than 30 days"; an outlined "New customer" button; search field; rows with a letter avatar, name, "since Oct 2 · 18 days", amount in purple; overdue rows get a thin red border and a red "30+ days" badge.
3. Customer detail: purple balance card ("Still owes ₱420.00", "took ₱900.00 · paid ₱480.00", "Owing since Oct 2 (18 days)", "Share statement" pill); big green "Bayad (payment)" button; outlined purple "Add utang"; a timeline history grouped by day, purple up-arrow dots for utang and green down-arrow dots for payments, with time and a "GCash"/"Cash" badge.
4. Bayad bottom sheet (over the customer screen, dimmed background): "Bayad (payment)", "Owes ₱420.00", three segmented choices Cash / GCash / Maya, amount field with ₱ prefix and an "All" button, "Show QR" + reference number field (when GCash/Maya), big green "Save bayad".
5. Counter Mode (simplified selling screen for helpers, no tab bar): title "Counter Mode" with an "Exit" (lock icon) button; a rounded camera viewfinder with green corner brackets, a pulsing green "ready" dot, and small round buttons for 1×/2× zoom, flashlight, switch camera; a big green total card "Total · 3 items · ₱58.00"; the item list; three small buttons "Pick product", "Again +1", "Undo"; "Paid by" segmented Cash / GCash / Maya; big green "Next customer".
6. A small top toast that slides in after a sale: green check "Sold 1 × Coke Mismo · ₱20.00".

Keep the same style on all screens. Use realistic Filipino store data (Coke Mismo, SkyFlakes, Lucky Me! Pancit Canton, Bear Brand sachet, egg, ice). Keep the words "utang", "bayad", "tubo", "puhunan" as they are.
```

## What to send back to Claude
1. **A screenshot (PNG) of every screen**, including the dark Home.
2. **The code export** (Stitch → Export → HTML/CSS or "Copy code"), pasted into a file like `design/stitch/home.html` in the project. Claude reads the exact colors, sizes, spacing and radius from it (it's not used directly: Sarry is React Native, so Claude rebuilds it with our own components).
3. One line per screen: what you like, what you don't.
