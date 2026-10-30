---
date: 2026-10-30
---
# Sarry animation prompt (for the website)

Short animations of Sarry to replace the still stickers on the website ([[Website look - dark hero, light page]]).
Give the tool one existing pose as the **reference image** (e.g. `website/images/sarry-hello.png`) so she stays the same character.

**Rule from the app ([[no-emojis-quick-motion]]):** short and plays **once** (about 1 second), then holds the last frame. No looping idle bobbing, no springy wobble.

## Base prompt (paste first, every time)
> Animate this exact character, keeping her design identical: Sarry, a cheerful young Filipina sari-sari store keeper in a cute chibi cartoon style. Big round head, dark brown hair tied in a ponytail, big dark eyes, rosy cheeks, small smile. White short-sleeve shirt, green apron with a front pocket and a small yellow price-tag pin, dark pants, white sneakers with green details. Thick dark outlines, flat colors, soft simple shading, same proportions and colors as the reference. Plain fully transparent background (or solid #00FF00 green screen if transparency isn't possible). Camera locked, character centered, whole body in frame with a little space around her. 1 second, 24 fps, plays once and ends on a calm held pose. No text, no extra objects unless listed below, no motion blur.

## One line per animation (add after the base prompt)
1. **Wave hello** (hero panel): she raises her right hand and waves twice, smiles wider, then lowers her hand to rest.
2. **Thumbs up** (records panel / install steps): she gives a confident thumbs up with her right hand and a small nod, holds it.
3. **Scanning** (10:00 AM): she holds a phone up as if scanning a product, a small green tick pops above the phone once.
4. **Writing in the listahan** (6:00 AM / 2:00 PM): she writes two quick lines in a small green notebook with a pencil, then looks up and smiles.
5. **Counting money** (9:00 PM): she counts three peso bills from one hand to the other, then nods happily.
6. **Celebrate** (closing band): she jumps once with both arms up, small yellow confetti pieces fall, she lands and smiles.

## What to bring back
- Best: **animated WebP with transparency** (or a **transparent WebM**), 400 x 400 px, under 300 KB each.
- Also OK: a PNG **sprite sheet** (frames in one row, transparent), or MP4 on green screen (Claude can key it out).
- Put them in `design/mascot/animated/`; Claude wires them so each plays once when it scrolls into view (and stays still for "reduce motion").

## Moves still missing (asked 2026-10-30)
The SVGator set covers hello, point, think, magnify, write, celebrate, money and search. Add these after the base prompt, and keep the same export as `sarry-svgator.zip` (24 PNG frames at 512 x 512, transparent). Nothing may pass in front of her face.
1. **Scan** (Sell in one tap, 10 AM): she holds a phone out at arm's length to the side, screen away from her, as if scanning a product. A small green tick pops beside the phone once, never over her face or body.
2. **Hand over** (shelf): she holds out one open hand toward the viewer's left at waist height, as if offering a product, leans in a little and smiles. The hand stays empty, because the website puts the product there.
3. **Thumbs up** (install step 3): she gives a thumbs up with her right hand, a small nod, and holds it. Nothing else appears.
4. **Closing** (9 PM): she pulls down an imaginary store shutter with both hands, dusts her hands once, and smiles tiredly.
