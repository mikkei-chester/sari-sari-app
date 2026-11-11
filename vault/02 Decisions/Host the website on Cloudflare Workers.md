---
date: 2026-11-10
status: decided
---
# Host the website on Cloudflare Workers

## The question
Where does the Sarry website (`website/`, plain static HTML) live so anyone can open it?

## Options I considered
- **Netlify:** free, but monthly bandwidth caps.
- **GitHub Pages:** wants the site at the repo root or in `/docs`.
- **Cloudflare (Pages, now merged into Workers):** free, no bandwidth cap, fast in the Philippines.

## Decision
Cloudflare Workers with static assets. Project `sari-sari-app`, address `https://sari-sari-app.mikeechester06.workers.dev`.
- A separate git branch `website` holds only the `website/` folder, so the untested app code on `feature/1.8` never goes near the host.
- `website/wrangler.jsonc` says: publish the folder itself, use `404.html` for missing pages.
- `website/.assetsignore` hides the dev files (`.claude`, `.impeccable`, `DESIGN.md`, `PRODUCT.md`, `scripts`, config files).
- Deploy by hand for now: in a copy of the `website` branch, run `npx wrangler deploy` (the PC is logged in with `npx wrangler login`).

## Why
Free, nothing private is published, and no build step. The Git-connected build in the Cloudflare dashboard kept failing (see [[Cloudflare build ran wrangler preview]]), so hand deploys are the reliable way until that is sorted.

Related: [[Website]]
