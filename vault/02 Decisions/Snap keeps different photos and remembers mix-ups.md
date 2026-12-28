---
date: 2026-12-19
---
# Snap keeps different photos and remembers mix-ups

**Question:** how can Snap learn more from the same sales, without selling the wrong thing?

**Options:** real reinforcement learning (needs thousands of tries, and each wrong try is a wrong sale); or better rules for what it already learns from.

**Decision:** better rules.
- **Photos:** when an item has more than 7 learned photos, one Snap can't use goes first (broken or doubtful), else the older of the two most alike. Before, always the oldest.
- **Mix-ups:** Snap was sure it's Egg and you tap Salt: that pair is remembered. Snap sells one of them by itself only when it's 0.15 ahead of the other, until 5 right picks with both on the card.

**Why:** 7 almost equal photos teach less than 7 sides. The mix-up rule can only make Snap ask more, never sell more.

**Watch out:** an old package look can stay longer now. "Forget learned photos" on the product screen clears it. 0.15 and 5 are first guesses.
