---
confidence: 2
topic: ts
---
# TypeScript in this app

## In my own words
TypeScript is JavaScript plus labels that say what shape the data is. The editor warns me before the app even runs.

## The one type I need first
```ts
type Product = {
  id: number;
  name: string;
  price: number;
  stock: number;
  lowStockLevel: number;
};

const products: Product[] = [
  { id: 1, name: "Lucky Me Pancit Canton", price: 18, stock: 24, lowStockLevel: 6 },
  { id: 2, name: "Coke 1.5L", price: 75, stock: 4, lowStockLevel: 5 },
];
```

## Typing useState
```ts
const [products, setProducts] = useState<Product[]>([]);
```
Without `<Product[]>`, TS thinks an empty array can only ever be empty.

## Where I used it in the app
- `src/app/index.tsx`: `Product` type and `Product[]` array for the [[Product List]]

## Gotchas
- `.tsx` files are for screens/components (they have JSX); `.ts` for plain logic like database code.
- A red squiggle is a warning, not a crash — read the message, it usually names the exact field.
- SQLite columns use `low_stock_level`, my type uses `lowStockLevel`. Pick one style and convert in one place.
