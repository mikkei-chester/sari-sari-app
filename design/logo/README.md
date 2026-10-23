# Sarry logo files

The logo (2026-10-23): a hanging green price tag with a yellow ₱ + the word **Sarry** in a rounded bold font. Made with ChatGPT from our brief (Direction 2: tag with ₱ + the word), cut out with a script. The app **icon** is Sarry the Tindera's face (`design/app-icon/`).

| File | What it is | Use it for |
|---|---|---|
| `sarry-logo-light.png` | Green tag + dark green "Sarry", see-through | Light backgrounds: signs, receipts, posters |
| `sarry-logo-dark.png` | Same, the word in bright green | Dark backgrounds |
| `sarry-logo-white.png` | All white, see-through | On the brand green (splash screen) |
| `sarry-tag.png` | The tag alone | A small mark |
| `source-chatgpt-set.webp` | ChatGPT's original (light, white-on-green, tag) | The source of the files above |
| `source-chatgpt-fonts.webp` | ChatGPT's font variations | Reference |
| `drawn-v2/` | The earlier drawn version (SVG + PNG, `scripts/make-logo-files.py`) | Old; vector if ever needed |

In the app: `assets/images/sarry-logo-light.png` / `sarry-logo-dark.png` (`src/components/Logo.tsx` picks by light/dark mode), `assets/images/splash-icon.png` (the white logo; `app.json` paints the green, `imageWidth` 260).

These are pictures, not vectors. For big prints, ask for an SVG version or redraw it in a design tool.

## Colors
| Name | Hex |
|---|---|
| Green (tag) | `#1b7f4b` |
| Dark green (word on light) | `#0f5c35` |
| Bright green (word on dark) | `#2fa067` |
| Yellow (₱, string) | `#f6b93b` |
