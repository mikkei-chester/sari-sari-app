---
date: 2026-12-20
confidence: 1
---
# fetch and AbortController

## In my own words
`fetch(address)` asks a website for something. It's a Promise, so we `await` it. It can take forever, so an `AbortController` works like a stop button: a timer presses it after 8 seconds and `fetch` throws an error, which we `catch`.

## Smallest example
```ts
const stopper = new AbortController();
const timer = setTimeout(() => stopper.abort(), 8000);
try {
  const response = await fetch("https://example.com/data.json", { signal: stopper.signal });
  const data = await response.json();
} finally {
  clearTimeout(timer); // runs whether it worked or not
}
```

## Where I used it
`src/onlineName.ts` ([[Names from the barcode - online, only when turned on]])

## Gotchas
- `fetch` doesn't throw for "404 not found": check `response.ok` or `response.status`.
- What comes back is made by someone else: check every part before using it (`unknown` = "I don't know what this is yet").
- The page can close before the answer comes, so the effect's cleanup sets `left = true`.
