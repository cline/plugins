# Cobrain

Persistent Markdown memory, shared by every AI you connect to it. Cline reads what your brain knows about a project before it starts working on it, and saves decisions and findings while it works.

## Install

```bash
cline plugin install cobrain
```

Then run `cline mcp`, choose Authorize OAuth and sign in to Cobrain.

## Requirements

- A [Cobrain](https://cobrain.space) account. There is a free plan.
- No API keys and no environment variables.

## What it adds

- The remote MCP server `https://cobrain.space/mcp` (OAuth).
- One rule that asks the agent to call `start_session` before the first real piece of work.

## Security notes

- The plugin has no hooks, runs no commands and reads no files.
- Notes are read and written only through the MCP tools, after you sign in, and those calls go to cobrain.space.
- Some tools can change, move or delete notes. Cobrain keeps a 30-day trash.

## Examples

- "Load what my brain knows about this project."
- "Save today's decisions to my brain."
