---
status: fixed
---
# Floating button jumps sideways when pressed

## Error message
None. Found in the motion audit on 2026-10-30, from the CSS. Pressing the phone's bottom "How to get Sarry" button would shift it to the right.

## Cause
It's centered with `transform: translateX(-50%)`, but `.pill:active` sets `transform: scale(0.97)`. A new `transform` replaces the old one, so the centering was lost during the press.

## Fix
`.sticky-get:active { transform: translateX(-50%) scale(0.97); }`

## Lesson
`transform` is one property. Anything centered with it must repeat that part in its `:active` state.

Same audit, also fixed: a swipe that ended on a back phone also fired its click (jumped to the wrong screen), and Sarry's chat bubble changed size when the typing dots turned into text.
