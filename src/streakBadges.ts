// Each painting includes Sarry, the frame and a blank number plate.
// A "require" with a fixed path is how React Native loads a picture bundled
// in the app; the path can't be built from a variable, so each one is listed.
// Record<number, ...> is an object whose keys are numbers (the day counts).
import { ImageSourcePropType } from "react-native";

export const STREAK_BADGE_IMAGES: Record<number, ImageSourcePropType> = {
  3: require("../assets/streak-badges/sarry-03.webp"),
  7: require("../assets/streak-badges/sarry-07.webp"),
  30: require("../assets/streak-badges/sarry-30.webp"),
  100: require("../assets/streak-badges/sarry-100.webp"),
  365: require("../assets/streak-badges/sarry-365.webp"),
};

// Not earned yet: the same painting in grey with a lock, so you can see what's
// coming (made by the script on feature/1.9)
export const LOCKED_BADGE_IMAGES: Record<number, ImageSourcePropType> = {
  3: require("../assets/streak-badges/sarry-locked-03.webp"),
  7: require("../assets/streak-badges/sarry-locked-07.webp"),
  30: require("../assets/streak-badges/sarry-locked-30.webp"),
  100: require("../assets/streak-badges/sarry-locked-100.webp"),
  365: require("../assets/streak-badges/sarry-locked-365.webp"),
};

export function isGoldBadge(milestone: number): boolean {
  return milestone >= 100;
}
