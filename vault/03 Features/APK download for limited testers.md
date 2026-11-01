---
status: todo
date: 2026-11-01
---
# APK download for limited testers

Mikkei (2026-11-01): remind about this. The app's test will be limited to a small group of users, then the APK goes on the website.

## Order
1. [ ] Finish the test pass ([[Release 1.7.0]])
2. [ ] Build 1.7.0, use it on both phones for a few days
3. [ ] Limited test: a few store owners. Mikkei to decide who and how many
4. [ ] Put the APK on the website, after the limited test ([[Website]])

## Limiting the testers
A shared APK link works for anyone who has it, and the app has no accounts or server ([[Local SQLite, no server]]). So the simple limit is sharing the link privately, not on the public website. A real lock, such as invite codes, isn't decided or built.

## Before the website
- Install steps with screenshots, and why Android warns about it
- Say plainly: uninstalling or losing the phone loses the store's data unless it's backed up
- Show version, date and file size (about 101 MB last measured)
- Host the file in a separate public GitHub repo's Releases: this repo is private, and the file is too big for GitHub Pages (100 MB) or Cloudflare Pages (25 MB)
- Don't link the EAS download directly: it isn't meant as a permanent public link
