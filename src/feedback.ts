import { AudioPlayer, createAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";

// What the phone does after a scan or a sale, so you know it worked
// without looking at the screen:
//   scanOk()    → a short beep (if the Scan sound setting is on) + a light buzz
//   scanError() → no beep, a double "error" buzz (unknown / out of stock)
//   saleDone()  → the "success" buzz (the receipt after Done)
//
// Haptics = the phone's vibration motor, used for short taps instead of a
// long ring. The functions don't wait for anything (no await needed).

// The beep player is made the first time it's needed, then reused
let beepPlayer: AudioPlayer | null = null;
// The Settings switch. Loaded when the app starts (see useTheme.tsx).
let soundOn = true;

export function setScanSoundOn(on: boolean) {
  soundOn = on;
}

function beep() {
  try {
    if (beepPlayer === null) {
      beepPlayer = createAudioPlayer(require("../assets/sounds/beep.wav"));
    }
    // Back to the start, so beeps right after each other all play
    beepPlayer.seekTo(0);
    beepPlayer.play();
  } catch (error) {
    console.log("Couldn't beep:", error); // never stop a sale over a sound
  }
}

// .catch: some phones have no vibration motor; that's fine, just skip it
export function scanOk() {
  if (soundOn) {
    beep();
  }
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

export function scanError() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
}

// A tiny tick when a key on the PIN pad is pressed
export function keyTap() {
  Haptics.selectionAsync().catch(() => {});
}

export function saleDone() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
