# Name suggestions: own items first, offline

**Question:** Typing names takes the most time when adding items. What do we build first?

**Options:** names from the barcode (Open Food Facts) · suggestions while typing · copy a similar item · read the pack (ML Kit) · name later. All in [[Faster item names]].

**Decision:** Suggestions while typing, in Add Product only.
- From the store's own items (without their size) and the Essentials list, own items first, at most 4 buttons.
- Tapping fills in the name, the category and whether the stock is counted. A category the owner picked is never changed. Emptying the name takes the fill-in back.
- The same name as an item in the store shows a note, not a warning: two can be on purpose.

**Why:** No internet, no new library, no license to check, and it works for items without a barcode. Barcode names wait until we know how many of the store's items are on that list.
