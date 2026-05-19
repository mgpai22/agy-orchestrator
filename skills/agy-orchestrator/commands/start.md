# `agy-agent start`

Start a steerable interactive Antigravity session in tmux

## Command Instructions

- Use for longer investigations or tasks that need follow-up steering.
- Review output with `agy-agent output <job-id> --tail 160` before trusting the worker.

## Usage

```
agy-agent start "<prompt>" [flags]
```

## Arguments

| Argument | Type | Required | Description |
| -------- | ---- | -------- | ----------- |
| `prompt` | string | Yes | Initial prompt to send to Antigravity |

## Flags

| Flag | Type | Required | Description |
| ---- | ---- | -------- | ----------- |
| `--add-dir` | string | No | Additional workspace directory to grant to Antigravity. Can be specified multiple times |
| `--cwd` | string | No | Working directory for the delegated Antigravity task |
| `--dry-run` | boolean | No | Print the command that would run without executing it. Default: `false` |
| `--map` | string | No | Prompt path mapping in host:agent form. Can be specified multiple times |
| `--sandbox` | boolean | No | Run Antigravity with sandboxing enabled. Default: `true` |

## Command Documentation Authority

You must treat only the arguments, flags, options, aliases, and defaults documented in this file as supported for this command.
You must not infer or invent additional command-line options.

______________________________________________________________________

Parent: [`agy-agent`](agy-agent.md)

[Skill Overview](../SKILL.md)
