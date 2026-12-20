---
name: Sarry website
description: A bright green and mango page for sari-sari store owners, where the app itself can be tried on the page.
colors:
  sarry-green: "#1B7F4B"
  deep-green: "#0F4D2E"
  mango: "#F6B93B"
  dark-green: "#0C3A24"
  purple: "#5B2D8E"
  ink: "#1C2420"
  ink-soft: "#5B6660"
  cream: "#FFF4DF"
  white: "#FFFFFF"
  green-mist: "#EAF3EC"
  line: "#EAD9B8"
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
    fontWeight: 800
    lineHeight: 1.06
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
    backgroundColor: "{colors.mango}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "52px"
    padding: "0 26px"
  button-on-mango:
    backgroundColor: "{colors.dark-green}"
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

The real app screens carry the page. Sarry appears only in the day story and the closing band, so she stays special. Around them are whole bands of green and mango with quiet cream between. Mikkei picked mango on 2026-12-20, after the paper-and-green page felt bland: `vault/02 Decisions/Website accent - mango.md`.

## Colors
Each color has one job.

- **The first screen is dark green** (dark green edges, Sarry green glow at the bottom), everything in the middle: notebook, phone, widgets. It was all mango for a day: too bright.
- **Sarry green** is the main color: "Made behind a real counter", the closing band, the first question panel, links.
- **Mango** is the one accent: a few words and the button in the first screen, the whole "Try Sarry" band, the picked choice on a switch, and the main button on green.
- **Dark green** is the main button on mango, and the last question panel. **Deep green** (#0F4D2E) is the footer and the privacy and 404 pages.
- **Purple** is only for utang, like in the app.
- **Cream** is the quiet background between the bands, with **white** cards on it.
- **Pen blue** (#23408E) is only for handwriting. Ruled lines are #CBD9E6 and the margin line is #E3A09A.
- **Ink** for text, **ink-soft** for small text. Both pass 4.5:1 on cream and white.
- **Night** is only for the end of the day story's sky.
- **Kept from the app on purpose:** utang purple (amounts owed, the same color the app uses for utang), overdue red, and the off-white of the listahan notebook and the receipt paper.

The day story's sky is the one place colors change: it scrolls (leave it as it is: Mikkei likes it) from soft dawn peach to pale blue to warm afternoon to night. Its colors are `skyStops` in `site.js`, and text there stays at least 7:1.

## Typography
Plus Jakarta Sans for headings, labels and buttons; Inter for reading; **"Nothing You Could Do"** (`fonts/pen-latin.woff2`, Google Fonts) only for words written in the notebook, 23px on slips, 17px on the first-screen page on phones. Never use it for titles or buttons. It writes "1/4" like "114", so avoid fractions. All three are served from `fonts/` (Latin, plus a tiny file with only the peso sign).

- Headings are tight (negative letter spacing) and balanced; body text is 17px with relaxed line height.
- Sentences are never below 16px, and labels never below 13px, because some readers wear reading glasses.
- Lines stop at about 62 characters.

## Layout
- Content is at most 1200px wide, with 16px gutters on phones and 32px on laptops.
- Sections have 64px padding on phones and 96px on laptops. A heading sits 32px (phone) or 40px (laptop) above its content.
- Section heads vary on purpose: centered for the day story, on the left everywhere else.
- On phones, keep a tap and its result on screen together.
- Nothing may scroll sideways at 320px.

## Elevation & Depth
Soft, tinted shadows only, with an offset: `--shadow` for cards, `--shadow-phone` for phone frames. No glows, no hard offset shadows, no gradients as decoration (the only gradient-like effect is the scrolling sky).

## Shapes
- Corners: 6px tags, 18px small cards and bubbles, 24px big cards, 28px the four question panels, pills for buttons and chips.
- Lines are thin: 1px `line` for cards and panels, 1.5px `line-strong` for the customer's speech.
- **A thick dark outline (2px `sarry-outline`) means Sarry is talking.** Only her speech bubbles have it.
- Sections meet in straight lines. Only the day story keeps its cloud edge.

## Components
- **Main button:** mango pill with ink text on green, dark green pill with white text on mango, 52px tall (56px in the main spots). Presses down to 97%. One action on the whole page: "Join the test on Facebook", until the download link exists.
- **Notebook page and slips:** ruled paper with a red margin line. The names and amounts must match the app picture beside them, and must be made up.
- **Tappable slip** ("How much is it all?"): the app's product cards as real buttons; a tap writes a line on the slip, changes the total and takes one off the stock. The slip keeps room for every product, so nothing moves while you tap. Without JavaScript it stays a filled-in example.
- **The phones are the app** (`phone.js`, `phone.css`): every phone can be used, with made-up data. All phones and notebooks share ONE store, so a bayad on one shows everywhere. The screens are copied by hand from `scripts/render-website-screens/screens.html` (points on a 360-wide screen, scaled to the frame): if a screen changes in the app, change it in both. A part of the app that isn't built here says so when tapped; nothing is dead. A phone scrolls inside only after it's tapped, so it never traps the page. With the keyboard each one is a single stop until you press Enter.
- **Widgets** (`widgets` in `phone.js`): the app's home screen widgets, drawn once and used twice, beside the first phone (a tap opens that screen on it) and on the phone in "See the store without opening the app", where the list adds and removes them. Names stay hidden on the Utang one, like in the app. `screens/widgets.webp` is the picture for no JavaScript.
- **Tappable utang names** (first screen, "Who still owes me?", 2 PM): tap to cross out (paid in full), tap again to undo.
- **Tappable shopping list** ("What do I need to buy?"): − and + change the total, a tick crosses the item out in the app and in the notebook.
- **The ???** ("How much did I earn today?"): tap it and the pen writes the puhunan, then the tubo.
- **Pressed, pointed at, keyboard:** mouse = a small color change, pressing = darker or smaller at once, keyboard = a 3px ring (deep green on light and mango parts, white on green, purple and night parts, pen blue in the notebook).
- **Close-ups:** `screens/close-*.webp`, parts of real screens at 3x, made by `scripts/render-website-screens/render.mjs`.
- **Switches** ("Made behind a real counter"): text size, light / dark, me / my helper. They change the phone beside them, and follow it when the same thing is changed inside the phone.
- **Your store's name** (closing band): what you type shows on the phone. It isn't saved or sent.
- **The pictures in the frames** stay as the fallback without JavaScript. They are built by `scripts/make-website-screens.py`, which paints a plain 9:41 status bar and removes private details.
- **Sarry:** the only illustrated character. Her moves are small animated pictures in `images/sarry/` that play once (a few repeat while on screen). Tap her to replay.
- **Questions:** a plain open / close list (`<details>`), with the plus right before the question.

When the page opens, the notebook lines are written in once and the paid name is crossed out (about 2 seconds, CSS only).

Motion: short and purposeful (150–300ms for responses, a little longer for things that travel or "print"), strong ease-out curves, transform and opacity only, nothing loops forever, and "reduce motion" turns it all off. See `vault/02 Decisions/Emil Kowalski motion skills for the website.md`.

## Do's and Don'ts
- **Do** let the real app screens prove the point. Use sample names ("Rosa's Store", "Aling Nena") and free stock photos, never a real store's data.
- **Do** keep new art flat, in this palette, with no thick outlines.
- **Don't** add another illustrated character, or faces on objects. Sarry is the only one.
- **Don't** add another accent. Green, mango and cream are the bands; purple is only for utang.
- **Don't** show real brands, logos, the owner's QR code, or camera views of a real room.
- **Don't** use emojis in text.
