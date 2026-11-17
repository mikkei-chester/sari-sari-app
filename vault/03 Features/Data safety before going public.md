---
status: doing
version: 1.9.0
group: Going public
---
# Data safety before going public

Step 1 of [[Sarry Going Public Plan 2026-11-17]] (section 4). Backup, automatic backup and reminders
already existed ([[Phase 0 - Backup and Restore]], [[Automatic backup]]).

## What was built (2026-11-17, NOT tested on the phone)
- **Utang widget without names by default:** `widgetData.ts` only fills `topDebtor` when the setting
  `widget_show_names` is "1". Settings → Safety and data has a new switch "Names on the Utang widget"
  (off), which saves and redraws the widgets. Decision: [[Utang widget shows no names by default]].
- **Changing phones card** on Backup & restore (under Restore): 3 steps + a red line "Uninstalling Sarry
  or clearing its data deletes the whole store…".
- `.gitignore`: `*.keystore`, `credentials.json` added (a downloaded signing key can't be committed).
- Signing key steps for Mikkei: [[Signing key and updates]].

## Not built (later, needs a decision)
- **Backup password** (encrypt the file). Needs an encryption library (`expo-crypto` only hashes), so a
  decision note first. The on-screen privacy warning stays until then.

## Done when
- [x] Built, `npx tsc` clean
- [ ] Phone (a build with widgets): Utang widget shows the total and count, **no name**; turn the switch
      on → the top name appears; off → gone again
- [ ] Phone: Backup & restore → the "Changing phones?" card reads well, light and dark mode
- [ ] **Restore on a second phone:** back up on phone A, install the same APK on phone B, restore,
      check products, utang, photos and the GCash/Maya QR are all there
- [ ] Mikkei: the to-do list in [[Signing key and updates]]
