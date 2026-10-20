---
date: 2026-10-21
status: fixed
---
# Failed to download remote update

## Error message
Expo Go: "Something went wrong" → View error log: `Uncaught Error: java.io.IOException: Failed to download remote update`. The terminal showed no "Bundling…" at all.

## Cause
The phone couldn't reach the computer at `exp://192.168.254.104:8081` (the PC itself could). The Wi-Fi is marked **Public** in Windows and Radmin VPN is on; the network path phone → PC was blocked. Not the code: `npx expo export` and `expo-doctor` were fine.

## Fix
Tunnel mode: `npx expo start --tunnel` (goes through the internet, not the local Wi-Fi).
`npx expo start --tunnel` first said "Install @expo/ngrok@^4.1.0 and try again" even after installing it globally (the global folder is under the user folder with a space in its name, "my pc") → installed it in the project: `npm install --save-dev @expo/ngrok@^4.1.0`.

## Lesson
If the terminal never prints "Bundling", the phone didn't reach the PC: it's the network, not the app. Tunnel mode always works.
