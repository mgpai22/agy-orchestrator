---
name: agy-orchestrator
description: Use agy-agent to delegate work to Antigravity CLI workers, inspect job output, and steer interactive tmux-backed sessions.
compatibility: Requires agy-agent on PATH and Antigravity CLI (agy) installed locally with Google login completed.
allowed-tools: Bash(agy-agent *)
metadata:
  version: 0.1.0
---

# agy-orchestrator

Delegate work to Antigravity CLI workers

You should use this skill when you need accurate help with `agy-orchestrator` commands, including command selection, syntax, arguments, flags, defaults, and subcommands.

## How to Use This Skill

1. You must find the command that best matches the user's task from the Command Reference below.
1. You must check the `Type` column before suggesting execution: `runnable` and `runnable, group` commands can be executed, while `group` commands are organizational only.
1. You should read only the linked file or files you need from `commands/`.
1. You must read a command's file before answering a command-specific question or suggesting that command.
1. You must treat the command file as the source of truth for usage, arguments, flags, aliases, and defaults.
1. If a flag, argument, alias, or default is not documented there, you must say it is not documented instead of guessing.

## General Guidance

- Keep the current agent as the task owner. Treat Antigravity output as input to review, not as final truth.
- Prefer read-only prompts unless the user explicitly wants the Antigravity worker to edit files.
- If delegating edits, assign a narrow, disjoint file scope and tell the worker not to touch unrelated files.
- Continue local non-overlapping work while an interactive worker runs.
- Inspect worker output before acting on it. Verify claims against the local repo before applying conclusions.
- Use `--add-dir <path>` only when the worker truly needs another folder.

## Command Reference

You should use this table to locate the command file you need.

| Command | Type | Documentation |
| ------- | ---- | ------------- |
| `agy-agent` | group | [commands/agy-agent.md](commands/agy-agent.md) |
| `agy-agent attach` | runnable | [commands/attach.md](commands/attach.md) |
| `agy-agent clean` | runnable | [commands/clean.md](commands/clean.md) |
| `agy-agent health` | runnable | [commands/health.md](commands/health.md) |
| `agy-agent jobs` | runnable | [commands/jobs.md](commands/jobs.md) |
| `agy-agent kill` | runnable | [commands/kill.md](commands/kill.md) |
| `agy-agent output` | runnable | [commands/output.md](commands/output.md) |
| `agy-agent run` | runnable | [commands/run.md](commands/run.md) |
| `agy-agent send` | runnable | [commands/send.md](commands/send.md) |
| `agy-agent show` | runnable | [commands/show.md](commands/show.md) |
| `agy-agent start` | runnable | [commands/start.md](commands/start.md) |
