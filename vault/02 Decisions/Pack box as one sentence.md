---
date: 2026-11-02
status: decided
---
# Pack box as one sentence

## Question
Mikkei: is the pack / bundle / case part of Add Product understandable to a store owner? It wasn't: one box ("Bought by the pack?") did three jobs (how a case counts in restock, a puhunan calculator, a whole-case selling price), asked for the name before the number, needed a Use tap, and had odd chips ("ream", "pack" inside "pack").

## Options
- A: One sentence: "It comes in a [case] of [24] pieces", then "I pay for one case" (puhunan fills in by itself) and "Sell the whole case too?" (optional).
- B: Split by job: buying in the money card, selling by the pack as its own switch.

## Decision
A (Mikkei's pick). Toggle "Comes in cases or boxes?". Chips: case, box, pack, dozen, bundle (dozen fills 12). The puhunan fills in while typing (`fillCostFromPack`), no Use button. The whole-case price line says how to use it: "Hold the item on Home to sell 1 case." The "Restock can count in cases" line now uses the real plural (`packWord`): "boxes", not "boxs".

## Why
People say it this way at the supplier ("isang case, 24 piraso"). One sentence in the order you'd say it, each extra line optional, nothing to copy by hand.
