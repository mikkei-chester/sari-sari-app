// Name suggestions for Add Product: type "pia" → "Piattos". They come from the
// store's own items and a list of common Filipino store products, so it all
// works offline.
// Plain functions, no screen. Drawn by src/components/NameIdeas.tsx.
import type { Product } from "@/db";
import { ESSENTIALS, MORE_NAMES } from "@/essentials";

export type NameIdea = {
  name: string;
  category: string; // "" = the item it came from has none
  loose: boolean; // true = sold loose: no stock count
};

const SHORTEST = 2; // letters typed before anything shows
const MOST = 4; // buttons at once: more would push the price off the screen

// "Nescafé 3-in-1" → "nescafe 3 in 1": no capitals, accents or marks, so
// "nescafe" also finds "Nescafé"
export function simple(text: string): string {
  return text
    .normalize("NFD") // "é" becomes "e" + a loose accent…
    .replace(/[\u0300-\u036f]/g, "") // …and the loose accents go away
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// "Piattos Cheese 40g" → "Piattos Cheese": the next one is often another size
function withoutSize(name: string): string {
  return name.replace(/\s+\d+([.,]\d+)?\s?(kg|g|ml|l|oz|pcs?)\.?$/i, "");
}

// Everything that can be suggested. The store's own items go first; the same
// name twice (two sizes of one item) is kept once.
export function allIdeas(products: Product[]): NameIdea[] {
  const own = products.map((product) => ({
    name: withoutSize(product.name.trim()),
    category: product.category ?? "",
    loose: !product.trackStock,
  }));
  const ready = [...ESSENTIALS, ...MORE_NAMES].map((item) => ({
    name: item.name,
    category: item.category,
    loose: item.loose === true,
  }));

  const seen = new Set<string>(); // a Set = a list that answers "is this in it?" fast
  const ideas: NameIdea[] = [];
  for (const idea of [...own, ...ready]) {
    const key = simple(idea.name);
    if (key !== "" && !seen.has(key)) {
      seen.add(key);
      ideas.push(idea);
    }
  }
  return ideas;
}

// The few that fit what was typed. Each typed word must START a word of the
// name: "pan can" finds "Lucky Me! Pancit Canton", but "an" doesn't.
export function findIdeas(ideas: NameIdea[], typed: string): NameIdea[] {
  const wanted = simple(typed);
  if (wanted.length < SHORTEST) {
    return [];
  }
  const typedWords = wanted.split(" ");

  const startsSame: NameIdea[] = []; // the whole name starts with it: shown first
  const others: NameIdea[] = [];
  for (const idea of ideas) {
    const key = simple(idea.name);
    if (key === wanted) {
      continue; // already typed in full
    }
    const words = key.split(" ");
    if (!typedWords.every((typedWord) => words.some((word) => word.startsWith(typedWord)))) {
      continue;
    }
    if (key.startsWith(wanted)) {
      startsSame.push(idea);
    } else {
      others.push(idea);
    }
  }
  return [...startsSame, ...others].slice(0, MOST);
}
