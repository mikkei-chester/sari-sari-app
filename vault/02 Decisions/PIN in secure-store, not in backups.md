---
date: 2026-10-20
status: decided
---
# PIN in secure-store, not in backups

## Question
Where do the owner PIN, the recovery code and "lock the app" live?

## Options
1. **The database `settings` table** (like the v5 PIN): simple, but plain text, and it travels inside every backup file.
2. **expo-secure-store, hashed:** the phone's keychain; only a SHA-256 hash with a random salt.

## Decision
Option 2 ([[Design Brief]] / [[Phase 4 - PIN Lock and Counter Mode]]).

## Why
- Anyone who gets a backup file can't read the PIN.
- A restored backup can never switch the lock on for a phone that has no PIN (no lock-out).
- The old plain `settings.owner_pin` is moved over and deleted at every start (`moveOldPin`), so old backups don't bring it back for long.

## Trade-off
After restoring on another phone, the PIN and lock must be set up again. Relock time, fingerprint on/off and Counter Mode stay in `settings` (harmless).
