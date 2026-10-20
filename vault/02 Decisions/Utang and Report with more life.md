---
date: 2026-10-20
status: decided
---
# Utang and Report with more life

## Question
Mikkei: Utang components are too big and "have no soul"; the Sales Report should look nicer. Keep it convenient.

## Decision (following the Stitch "Utang Ledger" and "Ulat Kita" screens)
- **Utang list**: purple gradient card (total, people owing, a tappable **overdue strip** → filter), search + New customer side by side, chips **All / Overdue 30d+ / Paid up**, compact rows: colored initials avatar, since-when, a **paid-progress bar** (`ProgressBar`, slides in), a red bar on the left of overdue rows, a 💬 button that sends a polite reminder (SMS / chat). Rows fade in.
- **Customer screen**: smaller balance number (small cents), uppercase small day titles, tighter timeline cards.
- **Report**: Today / 7 days / **30 days** segmented switch; green gradient hero = **net tubo** + margin %, then total sales and cash; **How customers paid** (one bar split Cash / GCash / Maya / Utang with % and ₱); sales chart; **busy hours** chart (2-hour blocks, the busiest highlighted); shortcuts to Insights / Transactions; expenses card; best-sellers with rank circles (#1 green). Close the day + details unchanged.

Links: [[Design References]] · [[Smaller buttons, motion, Pay online]]
