# Sarry logo files

Made by `scripts/make-logo-files.py` (run `python scripts/make-logo-files.py` to make them again).

| File | What it is | Use it for |
|---|---|---|
| `sarry-icon.svg` / `.png` | White tag on a green square (1024×1024) | The app icon look; social media profile picture |
| `sarry-tag-green.svg` / `.png` | Green tag, see-through around it | On white or light backgrounds |
| `sarry-tag-white.svg` / `.png` | White tag, see-through around it | On green or dark backgrounds |
| `sarry-wordmark.svg` / `.png` | The whole word "Sarry" (tag S + "arry") | Signs, receipts, posters |

- **SVG** = vector: open it in Figma, Canva, Inkscape or Illustrator to change shapes and colors. Stays sharp at any size.
- **PNG** = a picture, high resolution, ready to use.
- The letters are **text** in the SVGs (font: Segoe UI Black). In a design tool you may need **"Convert text to outlines / paths"** before sending the file to someone without that font.

## Colors
| Name | Hex |
|---|---|
| Green (main) | `#1b7f4b` |
| Yellow (string) | `#f6b93b` |
| White | `#ffffff` |

## Prompt to improve the logo
Copy this into an image AI (ChatGPT, Gemini, Canva Magic Design, Midjourney) or send it to a
designer. Attach `sarry-wordmark.png` and `sarry-icon.png` as the starting point.

```
Improve this logo for "Sarry", a mobile inventory and sales app for a small
sari-sari store (a Filipino neighborhood convenience store).

Keep the core idea: the letter "S" is a PRICE TAG (pointed end on the left,
a punched hole, a small string), followed by the letters "arry". The tag
should still read clearly as an "S".

Make it:
- modern, friendly and simple; flat design, no gradients, no 3D, no shadows
- warm and local, like a neighborhood store, not a bank or a tech company
- readable at very small sizes (a phone home-screen icon, about 48 px)
- in the same colors: green #1b7f4b (main), yellow #f6b93b (accent), white

Give me:
1. The full wordmark "Sarry" (tag S + "arry"), on a white background
2. An app icon: only the tag S, centered on a green #1b7f4b square,
   with generous empty space around it (it will be cut into a circle)
3. A one-color version of the tag S (all white), for Android themed icons

Ideas to try (optional): a rounder, softer tag; the string forming a small
curl or a peso sign; the "y" tail echoing the tag string; a hand-lettered
"arry" that feels like a store sign.
```

**Tip:** ask for 3–4 versions, pick the one you like, then ask for it as an **SVG** (or a PNG at
least 1024×1024 on a transparent background).

## Made a better version?
Put your new files here (an SVG, or a PNG at least 1024×1024) and tell Claude. The app uses the logo in 2 places:
1. **App icon and splash** → `assets/images/` (drawn by `scripts/make-icons.py`)
2. **Home header** → `src/components/Logo.tsx` (drawn with Views)

Both need to be updated so the app matches. A new app icon only shows after a **new APK build**.
