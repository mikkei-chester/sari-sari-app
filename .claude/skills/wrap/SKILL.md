---
name: wrap
description: End a work session on the sari-sari app - update the Obsidian vault, commit, push, and summarize.
---

Wrap up this session.

1. Look at what changed this session: `git status`, `git diff --stat`, and `git log` since the last
   push (`git log origin/main..HEAD --oneline`), plus our conversation.
2. Update the vault exactly as the "After finishing a task" section of `CLAUDE.md` says: today's dev
   log (fill `summary` in the frontmatter with one line, and the "What I did", "What broke",
   "What I learned" and "Next session" sections), feature checkboxes and status, bug notes,
   decision notes, learning notes, and the week plan checkboxes. Make sure `vault/Roadmap.md` is
   current: ticks, ▶ marker, "Where we are", `updated` and `last_commit`; and `vault/06 Reference/Code Map.md`
   (Index line + Details row) for any file added or changed.
   Keep "Where we are" short. In `vault/Conversations.md`: tick this conversation's "done when" if
   reached, move ▶ to the next row, and add any new idea from this session to "Parked".
3. If `graphify-out/` exists, update the graph for the code only: run `/graphify ./src --update`.
4. Commit everything (code and vault) with a clear message, then `git push`.
5. Give me a 3-line summary: what got done, what's next, anything I should test on my phone.

Extra notes from me to include in the dev log: $ARGUMENTS
