---
date: 2026-10-20
status: decided
---
# Smaller buttons, motion, Pay online

## Question
Mikkei (screenshots): some buttons are too big; add some life; and a QR option so a customer can pay utang online (in the store, or by sending the QR in chat).

## Decision
- **Buttons smaller to look at, same to tap:** `Button` normal 42 / big 50 / small 34 tall; `PressableScale` adds `hitSlop` 6 on every side, so the TAP area stays 48+ ([[Design Brief]]).
- **Life (Reanimated only):** Home tiles and product cards fade in from below one after another (`FadeInDown.delay`); a pulsing "live" dot on the money card (`PulseDot`, idea: rnui.dev Online Pulse) — **removed later the same day at Mikkei's request** (still dot now).
- **Pay online** on the customer screen (Bayad · Pay online · Add utang in one row): a sheet with GCash / Maya (only wallets with a saved QR), my QR + the amount, **Show big** (full screen, for paying in the store), **Send QR in chat** (`expo-sharing` shares the QR picture), **Send message** (amount + "send the reference number"), **They paid · record it** (opens Bayad filled in with the wallet + amount). No QR saved yet → "Add my QR" → More → GCash / Maya QR. No payment gateway: the money goes straight to the owner's wallet ([[Local SQLite, no server]]).

Links: [[Gradients with expo-linear-gradient]] · [[Design References]]
