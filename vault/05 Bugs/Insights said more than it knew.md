---
date: 2026-12-19
status: fixed
---
# Insights said more than it knew

## Error message
No error. B10 and B11 in [[Sarry Audit 2026-12-19]]: "Up 39% vs last week" with only 8 days of sales, and "Sun is your best day" right above "Shows up after a few more days of sales".

## Cause
- The trend showed as soon as the week before had any sale, so 7 days were compared with 1 or 2.
- The best day line needed 1 day with sales, its chart needed 3.

## Fix
`insights.tsx`: the trend needs `historyDays >= 14`. The best day line, Sarry's bubble and the chart now share one check (`enoughDays`). Busy hours had the same fault and got the same check.

Checked on Sarry Dev with 8 days of sales: no trend, no best day, no busiest time. With 14 days or more: not seen on the phone.

## Lesson
A sentence about a chart needs the same minimum data as the chart.
