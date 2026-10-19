import { Translations } from "@/i18n/en";

// The other languages may leave keys out (they show in English then).
// "Partial" = every key becomes optional; this one does it at every level:
//   { home: { scanToSell: string } }  →  { home?: { scanToSell?: string } }
// It's a "mapped type": [K in keyof T] goes through each key K of T.
export type PartialTranslations = {
  [Group in keyof Translations]?: {
    [Key in keyof Translations[Group]]?: string;
  };
};
