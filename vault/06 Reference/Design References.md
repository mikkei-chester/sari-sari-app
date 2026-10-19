---
updated: 2026-10-20
---
# Design References

**Read this note before any design work.** Every link or screenshot Mikkei sends goes here, with one line on what Mikkei liked about it. Rules for every screen: [[Design Brief]].

## Reference sources (read only, never installed)
| Source | Use it for | Rule |
|---|---|---|
| [gluestack-ui components](https://gluestack.io/ui/docs/components/all-components) | Component variants, states (pressed, disabled, invalid, focused) and accessibility props | Read only; we rebuild what we need in `src/components/` ([[Own design system, no UI library]]) |
| [rnui.dev](https://www.rnui.dev/) | Motion and interaction ideas | Before using an entry, tell Mikkei which libraries it needs. No Skia unless Mikkei approves. Reanimated + gesture-handler are already installed |

## From Mikkei
| Date | Link / screenshot | What Mikkei liked |
|---|---|---|
| 2026-10-18 | GCash app (balance card, bottom bar with the big middle Scan button) | Balance card with 👁 hide, the big round Scan in the bar ([[Bottom tab bar with a Scan button like GCash]]) |
| 2026-10-18 | `reference/` pictures (references 7 and 8) | Soft background, white rounded cards, green + warm yellow, stock pills, icon grid ([[Look and feel from the reference pictures]]) |
| 2026-10-20 | `reference/` 1–8 (all, re-read) | CLEAN: light text weights, bold only on key numbers, search + scan button at the top, compact rows with tiny badges, icons in soft tinted tiles, lots of white space |
| 2026-10-20 | Screenshot of the older Sarry APK | "Much cleaner": smaller text, search + scan at the top, small "+" next to Sell |
| 2026-10-20 | rnui.dev ideas (Toast, In-app notifications, Online pulse) | For motion: a slide-in "Sold!" toast, a pulsing "ready" dot on the scanner. Libraries not listed on the site; would rebuild with Reanimated (installed). Skip the Skia effects (Blazej Kustra's) and Keyboard Controller (not in Expo Go) |
| 2026-10-20 | gluestack-ui Button / Toast docs | Button: solid / outline / link × sizes xs–xl, states pressed / disabled / focus, spinner while loading. Toast: top/bottom placement, success / error / warning / info colors, 5 s default |
