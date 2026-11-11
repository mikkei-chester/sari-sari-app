---
confidence: 1
---
# IntersectionObserver

## In my own words
A browser helper that tells me when an element scrolls into (or out of) view. I give it a function; the browser calls it only when something changes, so I don't have to check the scroll position on every frame.

## Smallest example
```js
const watcher = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      entry.target.classList.add("seen");
    }
  });
}, { threshold: 0.6 }); // 60% of it must be visible
watcher.observe(document.querySelector(".moment-sarry"));
```

## Where I used it
`website/demo.js`: Sarry pops in when her part of the day shows up; the day section's background (`data-sky`) follows the moment in the middle of the screen (`rootMargin: "-45% 0px -45% 0px"` = only a thin band in the middle counts).

## Gotchas
- `unobserve` after the first time if it should only happen once.
- It's a web thing; in React Native the same idea is FlatList's `onViewableItemsChanged`.
