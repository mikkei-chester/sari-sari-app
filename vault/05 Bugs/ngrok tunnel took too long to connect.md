---
status: open
date: 2026-10-29
---
# ngrok tunnel took too long to connect

## Error message
`npx expo start --tunnel` → `CommandError: ngrok tunnel took too long to connect.`

## Cause
Tunnel mode sends the app through ngrok's servers on the internet (`@expo/ngrok`, installed in the project, see [[Failed to download remote update]]). If ngrok can't be reached in time (slow internet, ngrok busy, Windows Firewall or antivirus blocking `ngrok.exe`), Expo gives up. Nothing in the app's code causes it.

## Fix (to try, in order)
1. Don't use the tunnel when the phone is near the laptop: plain `npx expo start` with both on the same Wi-Fi.
2. Wi-Fi blocks phones from seeing the laptop (router "AP isolation")? Turn on the **phone's hotspot** and connect the laptop to it, then plain `npx expo start`. Another phone can join the same hotspot.
3. Need the tunnel (phone far away)? Run it again once (ngrok is often only slow); allow Node.js / ngrok through Windows Firewall when Windows asks.

## Lesson
The tunnel is the slow, fragile way. The hotspot gives the same "works anywhere" result without depending on ngrok.
