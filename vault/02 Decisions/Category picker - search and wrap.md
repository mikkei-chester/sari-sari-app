---
date: 2026-11-03
status: decided
---
# Category picker: search and wrap

## Question
Mikkei (screenshot of Add Product step 3): the categories should be easy to search. They were one sideways row of chips, cut off at the edge ("F…"), with a separate "+ Other" box for a new one.

## Options
- Keep the sideways row, add a search box.
- Wrap every chip onto lines + one search box that also makes new categories.

## Decision
The second (Mikkei asked for it to be expanded and searchable). In `ProductForm` (Add and Edit): a box "Search, or type a new one (e.g. Frozen)", then every chip wrapping onto lines, filtered while typing. No match → a dashed green chip "+ Add "Frozen"" (or press Done on the keyboard). "+ Other" and its box are gone (the search box does that job). An old product's own category always shows.

## Why
Nothing hidden off the side, one place to type, and a new category is one tap after typing it.
