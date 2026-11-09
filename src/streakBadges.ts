// Sarry's picture for each streak milestone (cropped from the 8 poses in
// assets/stuff/sarry-milestone-poses, 256 px, about 12 KB each).
// A "require" with a fixed path is how React Native loads a picture bundled
// in the app; the path can't be built from a variable, so each one is listed.
import { ImageSourcePropType } from "react-native";

export const STREAK_BADGE_IMAGES: Record<number, ImageSourcePropType> = {
  3: require("../assets/streak-badges/streak-03.webp"),
  7: require("../assets/streak-badges/streak-07.webp"),
  14: require("../assets/streak-badges/streak-14.webp"),
  30: require("../assets/streak-badges/streak-30.webp"),
  60: require("../assets/streak-badges/streak-60.webp"),
  100: require("../assets/streak-badges/streak-100.webp"),
  200: require("../assets/streak-badges/streak-200.webp"),
  365: require("../assets/streak-badges/streak-365.webp"),
};
