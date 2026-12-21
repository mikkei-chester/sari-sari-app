import { Redirect } from "expo-router";

// Expo Router shows this screen when an address doesn't match any screen,
// for example a link like "sarisariapp://home" (there is no "home" screen;
// Home is "/"). The "+" in the file name tells Expo Router this file is
// special: it is the "not found" screen, not a normal address.
//
// Store owners never type addresses, but a widget or a reminder could one day
// point to a screen that was renamed. Instead of a "page not found" screen
// (and the crash we saw in Sarry Dev, see vault bug "App closes on an address
// that doesn't exist"), we simply go to Home.
//
// <Redirect> swaps this screen for Home (like router.replace), so pressing
// Back afterwards doesn't come back here.
export default function NotFound() {
  return <Redirect href="/" />;
}
