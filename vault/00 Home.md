# 🏪 Sari-Sari App — Home

> Mobile inventory app for the store. Expo + React Native + SQLite.
> Start here every session.

## Where we are
→ [[Roadmap]] (checkpoint + next steps)
→ [[Sarry Features]] (everything Sarry can do today)
→ [[Week 1 Plan]]
→ [[Week 2 Plan]] (the Sarry upgrade, v9) · [[Design Brief]]
→ [[Sarry Going Public Plan 2026-11-17]] (BIR-safe wording, privacy, Play Store readiness, public roadmap; draft)

## Features
```dataview
TABLE status, version
FROM "03 Features"
SORT version ASC, status ASC
```

## Open bugs
```dataview
LIST
FROM "05 Bugs"
WHERE status != "fixed"
```

## Concepts to review (confidence ≤ 2)
```dataview
TABLE confidence
FROM "04 Learning"
WHERE confidence <= 2
SORT confidence ASC
```

## Recent dev log
```dataview
TABLE summary
FROM "01 Dev Log"
SORT file.name DESC
LIMIT 5
```

## Decisions
```dataview
LIST
FROM "02 Decisions"
```

---
*Needs the **Dataview** community plugin. Templates use **Templater** (set template folder to `Templates`).*
