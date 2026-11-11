---
date: 2026-11-10
status: open
---
# Cloudflare build ran wrangler preview

## Error message
`Your Wrangler configuration is missing a previews block to run this command` (build log: `Executing user deploy command: npx wrangler preview`). Also, while logging in by hand: `request_forbidden ... CSRF value from the token does not match`.

## Cause
- Cloudflare's Git build treats any branch that isn't the Production branch as a test branch and runs `wrangler preview`. The Production branch was `main`, and the website lives on `website`.
- Root directory was `/` (so it installed the whole Expo app) instead of `website`.
- Login: an old `wrangler login` still held port 8976 and caught the reply of the new one.

## Fix
- Production branch `website`, Root directory `website`, empty build command, deploy command `npx wrangler deploy`.
- Added `"previews": {}` to `website/wrangler.jsonc`.
- Stopped the stale login process, logged in again, deployed by hand with `npx wrangler deploy`.
- Still open: check that a push to `website` now deploys by itself.

## Lesson
Read the first line of the build log: it names the command that ran. After a deploy, the address can show Cloudflare "error 1042" or 404 for a few minutes before it works. Only one `wrangler login` at a time.

Related: [[Host the website on Cloudflare Workers]]
