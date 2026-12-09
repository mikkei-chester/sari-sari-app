---
updated: 2026-12-08
for: Antigravity
---
# Brief: rebuild the Screen Map from components (Figma mirror, step 4)

Read first: [[Figma Design Lab]] (section "Mirror rules") and [[Figma frames at phone size]].

## Goal
Every phone frame on the "Screen Map" page should look like the real app on Mikkei's phone. Each frame gets rebuilt
over a real screenshot, using only the components and variables Claude copied from the code.

## File
- Figma file `njpsyMySW3Rch8av14U9LD`, page "Screen Map" (`63:36`), 43 phone frames, already **360 × 800**.
- Components: page "Sarry Components" (`73:38`): Card `73:39`, Badge `73:53`, Section Header `73:60`,
  Button `73:385`, Tool Tile `74:256`, Product Card `74:277`, Search Bar `74:288`, List Row `74:377`,
  Input `74:389`, Tab Bar `75:444`, Speech Bubble `75:466`.
- Icons: page "Sarry Icons" (`58:2`), `icon/<name>`, Mode=Light. Pictures: page "Sarry Assets" (`9:2`).
- Variables: "Sarry Color" (Light / Dark), "Sarry Size". Text styles `Sarry/...`. Shadows `Sarry/Card shadow`, `Sarry/Bubble shadow`.

## Screenshots
- Mikkei takes them on the phone (app 1.9.0) and puts them in `sarry_pics/pics/2026-12/` (git-ignored).
- Named after the frame, e.g. `2A-home-normal.png`, `2B-receipt-cash.png`.
- They are 720 × 1600 px: scale to **exactly 50%** (360 × 800) so they cover the whole frame at x 0, y 0.
- A frame with no screenshot yet: skip it and list it in the dev log. Don't guess from memory.

## For each frame
1. Upload the screenshot and place it in the frame as the **bottom layer**, named `ref`, opacity 40%, locked.
2. Rebuild the frame's content on top **from component instances only** (swap icons and pictures with the
   instance-swap properties). Match the screenshot: positions, spacing, line wraps, which items show.
3. Spacing and colors: **variables and text styles only**. No raw hex, no detached instances.
4. Use real words from `src/i18n/en.ts` and the generic product names already in the map.
5. When it lines up, hide `ref` (keep it in the frame for the step-5 check).
6. If a component doesn't match the screenshot (wrong padding, size, color, wrap), **don't edit the component and
   don't detach it**. Write it down (frame, component, what's off) for Claude. One fix there fixes every screen.
7. Something no component covers (e.g. Money card, receipt, chart, PIN pad): build it in the frame from
   auto-layout + variables, name the layer `TODO component: <name>`, and list it in the dev log.

## Order
2A Home → 2B Scan to Sell & Receipt → 2C Utang → 2D Report & Close the day → 3A → 3B → 3C → 3D.
Stop after 2A and send Mikkei a screenshot before going on.

## Don't
- Don't resize frames or change the 360 × 800 size.
- Don't edit the "Sarry Components" or "Sarry Icons" pages (Claude owns them), or the 3 Design Lab screens.
- No brand-logo products (kopiko, ligo-sardines, lucky-me-canton, piattos, safeguard, silver-swan).
- No emojis in UI text. No app code changes.
- Only one agent edits the file at a time.

## Log (each session, append only)
In `vault/01 Dev Log/<today>.md` under "What I did":
- One line per section: frames rebuilt, frames skipped (no screenshot).
- **Component mismatches** for Claude: frame · component · what's off.
- **Missing components**: the `TODO component:` names.

## Done when
- [ ] Every frame with a screenshot has a hidden, locked `ref` layer and content built from instances.
- [ ] No raw hex fills and no detached instances in the rebuilt frames.
- [ ] Mismatches and missing components are logged for Claude (step 5).
