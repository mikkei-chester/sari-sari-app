# Context and Token Habits

Why the "Context and token habits" rules in `CLAUDE.md` exist. My usage panel showed that almost all
my limit went to long sessions where I switched tasks without clearing, and to coming back to idle
sessions after the cache had expired.

## How it works, in plain words
- **Every message re-sends the whole conversation.** Claude doesn't "remember" a chat. Each turn
  sends everything so far again. A long session makes every new message more expensive, even a
  short "ok".
- **The prompt cache makes that cheaper, but only for a while.** Recently sent text is cached and
  costs much less to send again. After an idle gap the cache expires, and the next message pays full
  price for the whole conversation.
- **Switching models resets the cache.** The new model has no cache yet, so the whole conversation
  gets sent at full price again. Start a new session for a different model instead.
- **/clear and /wrap are cheaper than /compact.** `/compact` has to read the whole conversation to
  write its summary. `/wrap` saves what matters to the vault, and `/clear` then starts fresh for
  almost nothing. Use `/compact` only when a task is half done and the context is getting big.
- **Reading files fills the context.** Every file read stays in the conversation and is re-sent each
  turn. Reading the Code Map and the vault notes first, then only the needed files, keeps it small. A
  subagent can do big searches and send back only the answer.

## My routine
1. One task per session.
2. Task done → `/wrap` → `/clear`.
3. Task not done but the session is long → `/compact` with a focus line (task, files changed, open
   bugs, next step).
4. Stepping away → `/wrap` or `/compact` first.
5. The vault is the memory between sessions. If it isn't in the vault, it's gone after `/clear`.

Related: [[Commands]], [[Code Map]]
