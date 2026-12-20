---
name: Sarry website
description: A calm, warm page for sari-sari store owners, where the real app screens and Sarry do the talking.
colors:
  sarry-green: "#1B7F4B"
  deep-green: "#0F4D2E"
  sari-yellow: "#F2B33D"
  yellow-soft: "#FBEFD4"
  ink: "#1C2420"
  ink-soft: "#5B6660"
  paper: "#FAF7F0"
  white: "#FFFFFF"
  green-mist: "#EAF3EC"
  line: "#E4DFD3"
  line-strong: "#CFC6B3"
  sarry-outline: "#2B1F1A"
  night: "#1F2A44"
  utang-purple: "#7B3FB8"
  overdue-red: "#B42424"
  notebook-paper: "#FFFDF7"
  receipt-paper: "#FFFDF6"
typography:
  display:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 4.7vw, 4.3rem)"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.045em"
  section-title:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 4.5vw, 2.75rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  card-title:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  body-small:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 800
    lineHeight: 1.2
rounded:
  tag: "6px"
  card-small: "18px"
  card: "24px"
  pill: "999px"
spacing:
  gutter-phone: "16px"
  gutter-laptop: "32px"
  section-phone: "64px"
  section-laptop: "96px"
  head-gap-phone: "32px"
  head-gap-laptop: "40px"
  tap-min: "44px"
components:
  button-primary:
    backgroundColor: "{colors.sari-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "52px"
    padding: "0 26px"
  button-secondary:
    backgroundColor: "{colors.sarry-green}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    height: "44px"
  card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.card}"
    padding: "24px"
  sarry-bubble:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card-small}"
    padding: "14px 16px"
---

# Sarry website

## Overview
A one-page website that explains Sarry, an offline Android app for sari-sari stores, and how to install it. Readers are store owners and their families, often on a cheap Android phone, sometimes with reading glasses. The page should feel calm and trustworthy, like an app you'd let near your money and utang records, but warm and Filipino, not corporate.

**The idea (Mikkei picked it on 2026-12-20): the listahan every store already keeps, beside the same thing in Sarry.** The first screen shows a handwritten utang page next to the app with the same names and amounts. Four owner questions follow, each with a notebook slip and a close-up of the app. It replaced the party flags, awning, jars, tricycle and chat bubbles, which felt childish.

The real app screens carry the page. Sarry appears only in the day story and the closing band, so she stays special. Everything around them is quiet: one strong color, warm paper backgrounds, flat drawings. Decided 2026-11-02 in `vault/02 Decisions/Website palette A - one green, warm paper.md`.

## Colors
One strong color, used the same way everywhere.

- **Sarry green** is the brand: links, the closing band, active states.
- **Deep green** is for the headline, the question titles, the footer, and the top of the privacy and 404 pages. The first screen is paper, not green.
- **Sari yellow** is for the main button and a few highlights only. Never a section background.
- **Paper** is the page. **White** is for cards and the "Try Sarry" section. **Green mist** is the one tinted band ("Made behind a real counter").
- **Pen blue** (#23408E) is only for handwriting. Ruled lines are #CBD9E6 and the margin line is #E3A09A.
- **Ink** for text, **ink-soft** for small text. Both pass 4.5:1 on paper and white.
- **Night** is only for the end of the day story's sky.
- **Kept from the app on purpose:** utang purple (amounts owed, the same color the app uses for utang), overdue red, and the off-white of the listahan notebook and the receipt paper.

The day story's sky is the one place colors change: it scrolls from soft dawn peach to pale blue to warm afternoon to night. Its colors are `skyStops` in `site.js`, and text there stays at least 7:1.

## Typography
Plus Jakarta Sans for headings, labels and buttons; Inter for reading; **"Nothing You Could Do"** (`fonts/pen-latin.woff2`, Google Fonts) only for words written in the notebook, 23px on slips, 17px on the first-screen page on phones. Never use it for titles or buttons. It writes "1/4" like "114", so avoid fractions. All three are served from `fonts/` (Latin, plus a tiny file with only the peso sign).

- Headings are tight (negative letter spacing) and balanced; body text is 17px with relaxed line height.
- Sentences are never below 16px, and labels never below 13px, because some readers wear reading glasses.
- Lines stop at about 62 characters.

## Layout
- Content is at most 1200px wide, with 16px gutters on phones and 32px on laptops.
- Sections have 64px padding on phones and 96px on laptops. A heading sits 32px (phone) or 40px (laptop) above its content.
- Section heads vary on purpose: centered for the day story, title beside its content for the maker, "Try Sarry" and questions sections.
- On phones, keep a tap and its result on screen together.
- Nothing may scroll sideways at 320px.

## Elevation & Depth
Soft, tinted shadows only, with an offset: `--shadow` for cards, `--shadow-phone` for phone frames. No glows, no hard offset shadows, no gradients as decoration (the only gradient-like effect is the scrolling sky).

## Shapes
- Corners: 6px tags, 18px small cards and bubbles, 24px big cards, pills for buttons and chips.
- Lines are thin: 1px `line` for cards and panels, 1.5px `line-strong` for the customer's speech.
- **A thick dark outline (2px `sarry-outline`) means Sarry is talking.** Only her speech bubbles have it.
- Sections meet in straight lines. Only the day story keeps its cloud edge.

## Components
- **Main button:** yellow pill, ink text, 52px tall (56px in the main spots). Presses down to 97%. One action on the whole page: "Join the test on Facebook", until the download link exists.
- **Notebook page and slips:** ruled paper with a red margin line. The names and amounts must match the app picture beside them, and must be made up.
- **Tappable slip** ("How much is it all?"): the app's product cards as real buttons; a tap writes a line on the slip, changes the total and takes one off the stock. The slip keeps room for every product, so nothing moves while you tap. Without JavaScript it stays a filled-in example.
- **Tappable utang page** (first screen): tap a name to cross it out; the phone's total, count and list follow, sorted like the app. The phone is a picture until the first tap, then `.live-utang` draws the changing parts on top in the picture's own points. If the Utang screen in `screens.html` changes, change `.live-utang` too.
- **Tappable shopping list** ("What do I need to buy?"): − and + change the total, a tick crosses the item out in the app and in the notebook.
- **The ???** ("How much did I earn today?"): tap it and the pen writes the puhunan, then the tubo.
- **Pressed, pointed at, keyboard:** mouse = a small color change, pressing = darker or smaller at once, keyboard = a 3px ring (deep green on light parts, white on green and night parts, pen blue in the notebook).
- **Close-ups:** `screens/close-*.webp`, parts of real screens at 3x, made by `scripts/render-website-screens/render.mjs`.
- **Phone frame:** dark rounded frame around a real app screenshot. Screens are built by `scripts/make-website-screens.py`, which paints a plain 9:41 status bar and removes private details.
- **Sarry:** the only illustrated character. Her moves are small animated pictures in `images/sarry/` that play once (a few repeat while on screen). Tap her to replay.
- **Questions:** a plain open / close list (`<details>`), with the plus right before the question.

When the page opens, the notebook lines are written in once and the paid name is crossed out (about 2 seconds, CSS only).

Motion: short and purposeful (150–300ms for responses, a little longer for things that travel or "print"), strong ease-out curves, transform and opacity only, nothing loops forever, and "reduce motion" turns it all off. See `vault/02 Decisions/Emil Kowalski motion skills for the website.md`.

## Do's and Don'ts
- **Do** let the real app screens prove the point. Use sample names ("Rosa's Store", "Aling Nena") and free stock photos, never a real store's data.
- **Do** keep new art flat, in this palette, with no thick outlines.
- **Don't** add another illustrated character, or faces on objects. Sarry is the only one.
- **Don't** add a new section background color. Use paper, white, or the one green-mist band.
- **Don't** show real brands, logos, the owner's QR code, or camera views of a real room.
- **Don't** use emojis in text.
