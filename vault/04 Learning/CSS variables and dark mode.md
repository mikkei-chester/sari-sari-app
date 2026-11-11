---
confidence: 1
---
# CSS variables and dark mode

## In my own words
A CSS variable (`--green`) is a named value I set once on `:root` and use everywhere with `var(--green)`. For dark mode I don't rewrite every rule: I set the same names again inside `@media (prefers-color-scheme: dark)`, and the whole page switches. Same idea as `useTheme().colors` in the app (light and dark sets with the same names).

## Smallest example
```css
:root { --background: #f8f5ef; --text: #191c1b; }
@media (prefers-color-scheme: dark) {
  :root { --background: #1b1e1d; --text: #f0f4f1; }
}
body { background: var(--background); color: var(--text); }
```
Pictures can switch too: `<picture><source srcset="logo-dark.png" media="(prefers-color-scheme: dark)"><img src="logo-light.png"></picture>`.

## Where I used it
`website/styles.css` (all colors), `website/index.html` (logo + icons with `<picture>`).

## Gotchas
- The page follows the phone's / computer's setting, there's no button for it.
- Something drawn black (the phone frame) disappears on a dark page: give it a light edge in dark mode (`--phone-edge`).
- A media query with `max-width` is the web's version of `useWindowDimensions`: different layout on small screens.
