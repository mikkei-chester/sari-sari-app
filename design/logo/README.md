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

## Made a better version?
Put your new files here (an SVG, or a PNG at least 1024×1024) and tell Claude. The app uses the logo in 2 places:
1. **App icon and splash** → `assets/images/` (drawn by `scripts/make-icons.py`)
2. **Home header** → `src/components/Logo.tsx` (drawn with Views)

Both need to be updated so the app matches. A new app icon only shows after a **new APK build**.
