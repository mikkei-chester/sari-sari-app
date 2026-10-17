---
confidence: 1
topic: react
---
# TextInput

## In my own words (one or two sentences)
A box you can type in, like `<input>` on the web. I keep what's typed in `useState` and the box shows that state.

## Smallest example
```tsx
const [text, setText] = useState("");
<TextInput value={text} onChangeText={setText} keyboardType="number-pad" />
```

## Where I used it in the app
- `src/app/index.tsx`: the restock quantity box in [[Sell and Restock]]

## Gotchas
- It always gives back **text**, even with a number keyboard. Use `parseInt(text, 10)`.
- `parseInt("")` and `parseInt("abc")` give `NaN`. Check with `isNaN(...)`.
