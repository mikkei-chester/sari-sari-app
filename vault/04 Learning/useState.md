---
confidence: 1
topic: react
---
# useState

## In my own words
A variable React remembers between renders. When I change it with the setter, the screen re-draws.

## Smallest example
```js
const [stock, setStock] = useState(10);

<Button title="Sell 1" onPress={() => setStock(stock - 1)} />
<Text>{stock} left</Text>
```

## Where I used it in the app
- [[Sell and Restock]] (before SQLite): `products` list + Sell 1 in `src/app/index.tsx`

## Gotchas
- Never change state directly (`stock = 5` does nothing). Always use the setter.
- For arrays/objects, make a **new** copy: `setProducts([...products, newProduct])`
