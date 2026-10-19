---
date: 2026-10-20
status: fixed
---
# claude is not recognized

## Error message
Running `claude mcp add stitch ...` in PowerShell did nothing useful: the `claude` command was not found.

## Cause
Claude Code is used through the **VS Code extension**, which doesn't put a `claude` command on the PATH.

## Fix
Run the same command through npx (Anthropic's own package, nothing installed permanently):
`npx -y @anthropic-ai/claude-code mcp add stitch --transport http https://stitch.googleapis.com/mcp --header "X-Goog-Api-Key: <key>" -s user`
then `npx -y @anthropic-ai/claude-code mcp list` → "stitch ... Connected", then reload VS Code.
`-s user` saves it in the user's own `.claude.json` (home folder), not in the project, so the key stays out of git.

## Lesson
Never paste an API key in the chat; if it happens, make a new key and delete the old one.
