---
date: 2026-12-28
---
# iPhone support: what it needs

**Question:** Can Sarry go on iPhone? (asked on Facebook, then by Mikkei)
**Done:** the iPhone settings (app id `com.mikkei.sarry`, icon, camera wording) and the code bundles for iPhone. No iPhone build was made, so nothing is proven to run.
**Still needed:**
1. An Apple Developer account (paid yearly). Mikkei signs up and pays.
2. An iPhone to test on.
3. A cloud build (EAS), because Windows can't build for iPhone. Testers install through TestFlight; there is no APK on iPhone.
4. A test pass: camera, Snap, popups with the keyboard, backup, sounds.
**Not on iPhone:** the home screen widgets (their library is Android only).
**Decision:** open. Suggested: after 1.11 is out.
