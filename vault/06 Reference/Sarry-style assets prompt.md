---
date: 2026-10-31
---
# Sarry-style assets prompt (for Manus)

Mikkei asked for every hand-coded drawing on the website to be redrawn in Sarry's real style, with real Filipino products on the shelf. See [[Website look - dark hero, light page]] and [[Sarry animation prompt]].

**Attach to Manus:** `website/images/sarry-hello.png`, `design/mascot/sarry-pose-sheet-manus.png`, and one real photo of each product.

**Done (2026-10-31):** Manus's files are in `assets/imgs/sarry-cartoon-assets/`. `scripts/make-website-art.py` repaints the real brands and makes small WebP files in `website/images/art/`. Re-run it after replacing any original.

**Stays as code on purpose:** awning, cabinet and planks (they stretch to any screen), receipt and Android drawings (real text), section edges. **Stays as is:** app icons, app screenshots, logo, Sarry's moves.

**Real brands:** Mikkei's call. Before publishing, get permission or switch to generic labels with the line at the end of the prompt, because real logos on a public site can look like an endorsement and raise trademark problems.

**If you run this again:** ask for normal canvas shapes for the street and flags, then cut them down. The wide canvases below made Manus squash the art ([[Manus art squashed to fit a wide canvas]]).

## Prompt

```text
Create a set of 25 separate cartoon assets for a website about Sarry, a sari-sari store app in the Philippines. Match the attached Sarry character images exactly in drawing style. Do not draw Sarry herself.

STYLE FOR EVERY ASSET
- Cute chibi cartoon, like a sticker.
- Thick, even, dark brown outline: #2B1F1A.
- Flat colors with one simple darker shade and one small white shine.
- No gradients, no 3D look, no glow, no realistic textures, no motion blur.
- No floor shadow or drop shadow.
- Fully transparent background, exported as PNG. If transparency is impossible, use solid magenta #FF00FF behind the asset, and do not use magenta anywhere in it.
- No watermark, signature, or "Made with Manus" label.
- Keep a little empty space around each asset so no outline is cut off.
- Deliver one file per asset, using the exact file name given, in a ZIP with the folders named below.

FOLDER: products
Canvas 1000 x 1200 px, portrait. Center each product, with its base touching the bottom edge of the canvas. Use the attached product photos for the shape, colors, and label layout. Simplify the label into the cartoon style, but keep the brand name large, correctly spelled, and readable at small size. Do not add icons or any other extra text.
1. product-ligo-sardines.png: a can of Ligo Sardines
2. product-safeguard.png: a box of Safeguard bath soap
3. product-candy-jar.png: a round glass store jar with a colored lid, filled with assorted wrapped candies, with the glass clearly see-through
4. product-silver-swan.png: a bottle of Silver Swan Soy Sauce
5. product-lucky-me-canton.png: a pack of Lucky Me! Pancit Canton
6. product-kopiko.png: a pack of Kopiko Brown Coffee
7. product-eggs.png: a small stack of brown eggs on a paper egg tray, with no brand
8. product-piattos.png: a bag of Piattos

FOLDER: stickers
Canvas 400 x 400 px, centered.
9. sticker-coin.png: a gold Philippine peso coin with the peso sign ₱
10. sticker-egg.png: one egg
11. sticker-sachet.png: one red coffee sachet with crimped top and bottom edges, with no brand
12. sticker-sparkle.png: a yellow four-point sparkle

FOLDER: sky
Canvas 600 x 600 px, centered, unless noted.
13. sun-face.png: a friendly round sun face with shiny eyes, rosy cheeks, and a small smile, with no rays
14. sun-rays.png: a separate ring of 10 chunky triangle rays with an empty center. It must line up around sun-face.png when both are stacked at the same size.
15. moon.png: a sleepy crescent moon with closed eyes, a rosy cheek, and a small "z z"
16. cloud-face.png: a white cloud with a pale blue shade, shiny eyes, rosy cheeks, and a small smile (canvas 800 x 450 px)
17. cloud-plain.png: a similar white cloud with no face (canvas 800 x 450 px)
18. star.png: a chunky yellow five-point star (canvas 200 x 200 px)

FOLDER: store
19. sachet-red.png, 20. sachet-yellow.png, 21. sachet-blue.png: three unbranded hanging coffee or shampoo sachets. Canvas 200 x 400 px. Each is a tall strip with a crimped bottom edge and a simple round or square label. All three have the same size and shape, with the top edge touching the top of the canvas, so they can hang side by side.
22. banderitas-strip.png: a string of five triangular Filipino fiesta flags in yellow, mint, coral, sky blue, and orange, hanging from a dark string. Canvas 880 x 184 px. It must repeat seamlessly side by side: the string must meet the same height at the left and right edges, and no flag may be cut off.

FOLDER: street
23. barangay-street.png: a side-on Filipino barangay street. Canvas 3200 x 440 px. From left to right: a small house with a red roof, a coconut palm, a small blue house, a power pole, then a sari-sari store in the exact center with a green and cream striped awning, a yellow "Sari-Sari Store" sign, shelves of small colorful products, and a wooden counter, then a coconut palm, a power pole, a house with a purple roof, a house with a green roof, and a coconut palm. A power line with two small birds runs across the top. A pale sandy road with white dashes runs along the full width of the bottom 20% of the canvas. No people or vehicles. Everything above the buildings stays transparent. Keep the store within the middle 1000 px, because phones show only that part.
24. tricycle-body.png: a Filipino motorcycle-with-sidecar tricycle seen from the side, facing right, with a green sidecar, yellow roof, red motorcycle, and a small cardboard box in the sidecar. No driver and no wheels drawn. Canvas 1100 x 700 px. Leave the wheel spaces empty.
25. tricycle-wheel.png: one black wheel with a white hub and one visible spoke line, so its spin can be seen. Canvas 200 x 200 px, centered. It must fit the wheel spaces of tricycle-body.png.

Before delivering, check that all 25 files exist with the exact names, the backgrounds are transparent, brand names are spelled correctly, and the style matches across the set.
```

**To switch to generic labels:** replace the product list's brand names with SARDINAS, SABON, TOYO, PANCIT, KAPE and CHICHIRYA, and add: "Use only these generic words. Do not copy any real brand's logo or packaging design."
