---
date: 2026-10-23
---
# Mascot - Sarry the Tindera

## Question
Which mascot gives Sarry "more life" ([[Design References]] 2026-10-23: chicken, Tarsi, Duolingo, platypus)?

## Options
Concept sheets made from Claude's prompt by ChatGPT, Manus and Gemini, each with 3 candidates:
- Sarry the Platypus (original, NOT Perry: Disney IP), cute, but not Filipino.
- **Sarry the Tindera**: a young Filipina store-keeper, green apron with a price-tag pin, holding a small notebook.
- Sarry the Carabao: Filipino and hardworking; it could double as the logo.

## Decision
**Sarry the Tindera, in ChatGPT's style** (soft, rounded, expressive, flat with gentle shading). Mikkei, 2026-10-23.

## Why
The most approachable "helpful assistant": she can talk to the user (tips, the welcome guide, celebrations). The logo will be designed separately to match. Next: a pose sheet (waving, happy, thinking, sleeping, celebrating, head) on a transparent background → `assets/mascot/` (~512 px, ~50–80 KB each) → a `Mascot` component, used only at the right moments (welcome, empty lists, Fully paid, Goal reached, lock screen). Check the image tool's terms allow commercial use before the Play Store.

## Update 2026-10-23: poses ready
Pose sheets from ChatGPT and Manus (originals in `design/mascot/`). Used the **ChatGPT** sheet (closest to the concept, more expressive). Cropped into 6 PNGs, 512 × 512, ~20–25 KB each (~140 KB total) in `assets/mascot/`: hello, happy, thinking, sleeping, celebrate, head. `src/components/Mascot.tsx`: `<Mascot pose size bounce />` (gentle 4 px breathing bounce; Reanimated skips it with Remove animations). Small leftover: a faint grey smudge right of the head icon (from the source sheet).

## Update 2026-10-23: placed
- Every empty list (`EmptyState`, pose from its icon: search / not found → thinking, all done ✓ → happy, empty → sleeping; `mascot` prop to override).
- Welcome: hello (bouncing) on step 1, happy on "How to sell".
- Lock screen: head above the logo. PIN popup: small head.
- Bawas Utang receipt: celebrate instead of the ✓ when fully paid.
- Home money card: tiny celebrate next to "Today's goal reached!".
Never on selling screens (Home grid, Scan to sell, Counter Mode).
