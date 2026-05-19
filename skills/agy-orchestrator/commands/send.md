# `agy-agent send`

Send steering feedback to a running interactive job

## Usage

```
agy-agent send <job-id> "<message>"
```

## Arguments

| Argument | Type | Required | Description |
| -------- | ---- | -------- | ----------- |
| `job-id` | string | Yes | Interactive job id |
| `message...` | string | Yes | Feedback or next instruction |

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
