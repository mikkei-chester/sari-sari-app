---
status: open
---
# Streak counter setState in effect
## Error message
Calling setState synchronously within an effect can trigger cascading renders.
## Cause
The existing count-up hook in `src/app/streak.tsx` calls `setShown(target)` directly when reduced motion is on.
## Fix
Pending. Keep reduced motion instant when revisiting the counter.
## Lesson
The lint finding is in the counter, separate from the [[Selling streak]] badge layout.
