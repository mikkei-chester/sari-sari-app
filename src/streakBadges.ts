// Each painting includes Sarry, the frame and a blank number plate.
// A "require" with a fixed path is how React Native loads a picture bundled
// in the app; the path can't be built from a variable, so each one is listed.
import { ImageSourcePropType } from "react-native";

export const STREAK_BADGE_IMAGES: Record<number, ImageSourcePropType> = {
  3: require("../assets/streak-badges/sarry-03.webp"),
  7: require("../assets/streak-badges/sarry-07.webp"),
  30: require("../assets/streak-badges/sarry-30.webp"),
  100: require("../assets/streak-badges/sarry-100.webp"),
  365: require("../assets/streak-badges/sarry-365.webp"),
};

export const LOCKED_BADGE_IMAGE: ImageSourcePropType = require("../assets/streak-badges/sarry-locked.webp");

export function isGoldBadge(milestone: number): boolean {
  return milestone >= 100;
}
