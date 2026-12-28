# Sarry Facebook posts: how to make one

For Mikkei and for any AI helper (Gemini, Antigravity). Every post has one app mock-up picture and one caption.

## Steps
1. Copy `example.json` to a new file, e.g. `design/facebook/templates/2027-01-stock.json`.
2. Change the words, screen and sticker.
3. Run: `python design/facebook/templates/make_post.py design/facebook/templates/2027-01-stock.json`
4. Open the picture in `design/facebook/posts/` and look at it: words readable, sticker not covering anything important.
5. Write the caption (below) in a `.md` file next to the picture.
6. Show Mikkei. Never post without Mikkei's yes.

Do not edit `make_post.py` to make a post. The look (colors, font, phone, waves) stays the same every time.

## Settings
| Setting | What it is |
|---|---|
| `file` | picture name, no `.png` |
| `tag` | yellow label at the top ("NEW IN SARRY 1.10", "SARRY TIP"); leave out for none |
| `small_line`, `big_line` | the headline, two short lines |
| `screen` | a picture name in `design/store/screens/`: home, scan-to-sell, sold, utang, sales-report, price-changes, train-snap, online-name, welcome |
| `pop` | optional enlarged card: `[x, y, width, height]` measured on the screenshot shrunk to 540 wide (half its real pixels) |
| `sticker` | a pose in `design/stickers/`, e.g. `sarry-pointing` |
| `sticker_spot` | `top-left`, `bottom-left` or `bottom-right` |

## Screens
Use only real Sarry screenshots with the made-up store ("Rosa's Store"). Never draw or generate a fake screen, and never use a real customer's name or numbers. A new screen is taken from Sarry Dev: `vault/02 Decisions/Store screenshots - two looks.md`.

## Caption
```
<Headline in plain words>

<2 or 3 short sentences: what it does and how it helps the store owner.>

The store in the picture is a sample. Sarry is free to try, for Android.
```

## Rules
- Only say what the app really does. Check `vault/03 Features/` if unsure. Not built yet: wholesale prices, selling per kilo, online or second phone, helper accounts.
- Sarry is pre-release (APK for testers). Say "free to try".
- No emojis. English or light Taglish.
- No website address or download link until Mikkei says so.
- A picture showing the sugar, flour or salt photo needs the photo credit line (`design/facebook/1.10/captions.md`).
