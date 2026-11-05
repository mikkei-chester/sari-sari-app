import { useEffect, useRef } from "react";

// A tiny "announcement" channel for Home's product cards: when Home undoes a
// sale or restocks, it tells THAT product's card, so the card can show it
// (a grey "+1" sinking back in, a green "+12" floating up). Only that card
// listens to its product, so the other cards don't redraw.
//
// Announce only from actions on Home itself: from another screen the card
// isn't in view, and an effect nobody sees is useless.
//
//   announceStockMove(product.id, { kind: "restocked", amount: 12 });
//   useStockMove(item.id, (move) => { ... });   // inside a card

export type StockMove = {
  kind: "undone" | "restocked";
  amount: number; // pieces back on the shelf
};

type Listener = (move: StockMove) => void;

// product id → the cards listening to it (a Set: each listener once)
const listeners = new Map<number, Set<Listener>>();

export function announceStockMove(productId: number, move: StockMove) {
  const forProduct = listeners.get(productId);
  if (forProduct === undefined) {
    return; // no card for it on screen right now
  }
  forProduct.forEach((listener) => listener(move));
}

// Calls `onMove` whenever a move is announced for `productId`, while the
// card is on screen. The ref always holds the newest onMove, so the card can
// pass a new function each draw without signing up again.
export function useStockMove(productId: number, onMove: Listener) {
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  useEffect(() => {
    const listener: Listener = (move) => onMoveRef.current(move);
    let forProduct = listeners.get(productId);
    if (forProduct === undefined) {
      forProduct = new Set();
      listeners.set(productId, forProduct);
    }
    forProduct.add(listener);
    // The card left the screen: stop listening
    return () => {
      forProduct.delete(listener);
      if (forProduct.size === 0) {
        listeners.delete(productId);
      }
    };
  }, [productId]);
}
