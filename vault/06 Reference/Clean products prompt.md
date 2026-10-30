---
date: 2026-10-31
---
# Clean products prompt (for Manus)

Mikkei picked clean illustrated products over characters, so Sarry is the only character on the website. See [[Website look - dark hero, light page]]. This replaces the six products with faces, plus the coin and star, from [[Sarry-style assets prompt]].

**Attach to Manus:** `website/images/sarry-hello.png`, `assets/imgs/sarry-cartoon-assets/products/product-candy-jar.png` and `assets/imgs/sarry-cartoon-assets/products/product-eggs.png`. Those two products are already the right style.

**Done (2026-10-31):** the files are in `assets/imgs/sarry-new-items/` and on the website through `scripts/make-website-art.py`.

## Prompt

```text
Create 8 separate cartoon illustrations of everyday Filipino sari-sari store items for a website for store owners. They should feel friendly but grown-up, like a neat illustration in a store flyer, not a children's cartoon.

Match the style of the attached candy jar and eggs exactly, and use the same outline style as the attached Sarry image. Do not draw Sarry.

STYLE FOR EVERY ITEM
- An object only: no faces, eyes, mouths, cheeks, arms, hands, legs, or shoes.
- Thick, even, dark brown outline: #2B1F1A.
- Flat colors with one simple darker shade and one small white shine.
- Simple package details are fine, such as a can's rim, crimped pack edges, or a bottle's shape.
- No gradients, no 3D look, no glow, no realistic textures.
- No floor shadow or drop shadow.
- Fully transparent background, exported as PNG. If transparency is impossible, use solid magenta #FF00FF behind the item, and do not use magenta anywhere in it.
- No watermark, signature, or "Made with Manus" label.
- Draw each item at its natural proportions. Never stretch or squash it to fit the canvas.
- Do not copy any real brand's logo, mascot, or package design. Use only the exact words given below, spelled exactly as written, large and readable at small size. Add no other text.

PRODUCTS
Canvas 1024 x 1229 px, portrait. Center each product, with its base touching the bottom edge of the canvas and a little empty space on both sides.
1. product-sardinas.png: a tall blue can with a metal top and a yellow label showing a small simple fish. Words: "SARDINAS" and, smaller, "sa kamatis".
2. product-sabon.png: a teal and white box of bath soap, slightly angled so one side shows, with a few simple bubbles. Words: "SABON" and, smaller, "pampaligo".
3. product-toyo.png: a dark brown soy sauce bottle with a red cap and a yellow oval label. Word: "TOYO".
4. product-pancit.png: a wide orange pack of instant noodles with crimped sides and a small bowl of noodles on it. Words: "PANCIT" and, smaller, "CANTON".
5. product-kape.png: a muted green pack of instant coffee with crimped top and bottom edges and a small coffee cup on it. Words: "KAPE" and, smaller, "3-in-1".
6. product-chichirya.png: a puffy purple snack bag with crimped top and bottom edges and a few yellow chips on it. Words: "CHICHIRYA" and, smaller, "keso".

SMALL ITEMS
Canvas 1024 x 1024 px, centered, with a little empty space all around.
7. sticker-coin.png: one gold Philippine peso coin with the peso sign ₱, seen from the front, with a raised rim.
8. star.png: one chunky yellow five-point star with slightly rounded points.

Before delivering, check that all 8 files exist with the exact names, no item has a face or limbs, the words are spelled correctly, the backgrounds are transparent, and the style matches the attached candy jar and eggs.
```
