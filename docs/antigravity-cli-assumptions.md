# Antigravity CLI Assumptions

This repo targets the locally installed `agy` CLI observed on this machine.

Observed command surface:

- `agy --print "<prompt>"` runs a non-interactive prompt and prints the response.
- `agy --print "<prompt>"` requires cached Google authentication. If credentials
  are missing, the CLI prints an authentication URL and waits for login.
- `agy --prompt-interactive "<prompt>"` starts an interactive session seeded with the prompt.
- `agy --add-dir <path>` grants additional workspace folders.
- `agy --sandbox` enables terminal sandboxing.
- `agy --log-file <path>` writes CLI logs.
- `agy --continue` resumes the last conversation.
- `agy --conversation <id>` resumes a specific previous conversation by id.
- `agy --dangerously-skip-permissions` exists but is intentionally not used by `agy-agent`.

V1 control model:

- `run` uses `agy --print` for one-shot delegation.
- `start` runs `agy --prompt-interactive` inside a detached tmux session so Codex or Claude can inspect logs and send steering messages.
- Conversation ids are not treated as a required contract. If future `agy` output exposes them reliably, `agy-agent` can persist them in `job.json`.
- Turn completion for interactive sessions is process/log based in v1. The parent agent should review `output` and decide when to steer, attach, or kill.

Safety defaults:

- Sandbox is on by default.
- Additional folders require explicit `--add-dir`.
- Non-workspace file access is not configured or enabled by this repo.
- Unsafe permission bypass flags are not passed.

Readiness checks:

- `agy-agent health` verifies that `agy` can complete a tiny headless
  `--print` prompt. This catches missing or expired authentication before a
  delegated job is created.
