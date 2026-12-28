---
status: fixed
date: 2026-11-18
---
# npm ECOMPROMISED Lock compromised

## Error message
```
npm warn exec The following package was not found and will be installed: wrangler@4.164.0
npm error code ECOMPROMISED
npm error Lock compromised
```
Seen when running `npx wrangler deploy` in the website worktree (`D:\Projects\sari-sari-website\website`).

## Cause
npm 11's `npx` puts a lock on its download folder while it fetches a package it doesn't have yet. If the download is slow (wrangler is big), the lock's "still alive" timer misses a beat and npm gives up. Nothing was wrong with the website or Cloudflare.

## Fix
Run it again with a fixed version: `npx --yes wrangler@4.164.0 deploy`. The second try worked, and later deploys are fast because wrangler is already downloaded.

## Lesson
Wrangler also writes a `.wrangler/` temp folder next to the site during a deploy, and the first deploy uploaded a file from it (it was not served: 404). `.wrangler` is now in `website/.assetsignore`. See [[Host the website on Cloudflare Workers]].
