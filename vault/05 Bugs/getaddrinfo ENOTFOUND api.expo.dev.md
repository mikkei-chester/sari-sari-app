---
date: 2026-10-22
status: fixed
---
# getaddrinfo ENOTFOUND api.expo.dev

## Error message
`eas build -p android --profile preview` →
`request to https://api.expo.dev/graphql failed, reason: getaddrinfo ENOTFOUND api.expo.dev` / `Error: GraphQL request failed.`

## Cause
The PC couldn't look up Expo's server name (DNS) at that moment: the internet / Wi-Fi blinked, or the VPN (Radmin) got in the way. Not the project. A minute later the same PC reached api.expo.dev fine.

## Fix
Run the build again. If it keeps failing:
1. Check the internet in a browser (expo.dev).
2. `ipconfig /flushdns` (PowerShell), then try again.
3. Turn off Radmin VPN while building.
4. Last resort: set the Wi-Fi's DNS to 1.1.1.1 / 8.8.8.8.

## Lesson
`ENOTFOUND` = "couldn't find the server's address": network, not code. Same family as [[Failed to download remote update]].
