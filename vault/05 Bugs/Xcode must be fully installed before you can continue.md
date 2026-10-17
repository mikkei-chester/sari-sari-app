---
date: 2026-10-18
status: fixed
---
# Xcode must be fully installed before you can continue

## Error message
```
? Xcode must be fully installed before you can continue. If this message is still occurring after
installing Xcode, you may need to finish the installation of the developer tools by running:
`sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`. Continue to the App Store? » (Y/n)
```
Shown in the terminal running `npx expo start`.

## Cause
Pressed `i` in the Expo terminal. `i` = open the iPhone simulator, which needs Xcode, and Xcode only runs on a Mac. This is a Windows PC.

## Fix
Type `n` + Enter. If the terminal looks stuck, Ctrl+C and `npx expo start` again.
Keep testing with Expo Go on the phone.

## Lesson
In the Expo terminal: `r` = reload the phone (useful). Don't press `i` (iPhone simulator, Mac only) or `a` (Android emulator, needs Android Studio).
