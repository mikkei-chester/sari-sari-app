import { useWindowDimensions } from "react-native";

// Sarry is made for a phone held upright. On a tablet or an unfolded phone the
// screens stay this wide, in the middle, instead of stretching (dp).
export const MAX_CONTENT_WIDTH = 640;
// Narrower than this, 3 product cards in a row are too small to read
export const TINY_WIDTH = 340;

// How wide the app's screens are: the whole phone, or the middle of a tablet
export function useContentWidth(): number {
  const { width } = useWindowDimensions();
  return Math.min(width, MAX_CONTENT_WIDTH);
}
