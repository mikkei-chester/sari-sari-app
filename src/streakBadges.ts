// Sarry's picture for each streak milestone (cropped from the poses in
// assets/stuff/sarry-milestone-poses, 256 px, about 12 KB each).
// A "require" with a fixed path is how React Native loads a picture bundled
// in the app; the path can't be built from a variable, so each one is listed.
import { ImageSourcePropType } from "react-native";

export const STREAK_BADGE_IMAGES: Record<number, ImageSourcePropType> = {
  3: require("../assets/streak-badges/streak-03.webp"), // flag: opened the first days
  7: require("../assets/streak-badges/streak-07.webp"), // calendar: a full week
  30: require("../assets/streak-badges/streak-30.webp"), // coins: a month of selling
  100: require("../assets/streak-badges/streak-100.webp"), // trophy
  365: require("../assets/streak-badges/streak-365.webp"), // crown: a whole year
};

// Two tiers: green for the first steps, gold for the big ones.
// The badge frame picks its colors from this.
export function isGoldBadge(milestone: number): boolean {
  return milestone >= 100;
}
