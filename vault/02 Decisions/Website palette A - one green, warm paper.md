---
date: 2026-11-02
---
# Website palette A: one green, warm paper

## Question
The website used mint, cream, yellow, sky blue, navy and brown sections next to each other, and cartoon art with thick outlines. Mikkei: "the usage of color backgrounds feels weird", wanted one palette to stick to, and art that is "not cartoonish, but still good-looking".

## Options
- **A. One green, warm paper:** Sarry green as the only strong color, deep green hero and footer, yellow only for the main button and small highlights, warm paper and white sections, one green-mist band.
- **B. Kraft and tomato:** cream and kraft browns, Sarry green, tomato red buttons. Warmer, more colors to keep in check.
Both were shown side by side (`website/.impeccable/review/palettes.html`, not published).

## Decision
A (Mikkei's pick, my recommendation). With it:
- **Shelf:** flat jars that hold each feature's icon in a round spot (Mikkei: the "jar enclosing the icon" was better). No products, no candy jar, no hanging sachets.
- **Sky:** flat sun with soft rays, flat clouds, a crescent moon and dot stars, in calmer colors. No outlines, no faces.
- **Hero:** calmer. No stickers, the phone nearly straight (-2 degrees), Sarry beside the phone instead of over its tab bar. Flags and receipt kept.
- **Install steps, cabinet, counter:** thin lines instead of thick dark outlines; the counter card is deep green.

| Color | Hex | Job |
|---|---|---|
| Sarry green | #1B7F4B | brand, links, closing band |
| Deep green | #0F4D2E | hero, footer, counter card |
| Sari yellow | #F2B33D | main button, step numbers, highlights |
| Ink | #1C2420 | text |
| Soft ink | #5B6660 | small text |
| Paper | #FAF7F0 | page, records, questions |
| White | #FFFFFF | install section, cards |
| Green mist | #EAF3EC | features band, jar spots |

The palette is the last block of `website/styles.css`. Sky colors are `skyStops` in `website/site.js`.

## Why
One strong color makes the app screens and Sarry the things people look at, and a calm page reads as trustworthy for money and utang. Same direction as Mikkei's app references 9 and 10: one brand color on calm neutrals. Sarry stays the only illustrated character ([[Sarry is the only character]]).

Still cartoon on purpose: Sarry and the tricycle. The fiesta flags are flat pennants in the palette (2026-11-02). A thick dark outline now means Sarry is talking; the customer's speech gets a thin line. See [[Website look - dark hero, light page]].
