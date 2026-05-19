# `agy-agent run`

Run a one-shot Antigravity task with agy --print

## Command Instructions

- Use for short tasks where a single response is enough.
- Use `--json` when another agent or script needs the stored job metadata.

## Usage

```
agy-agent run "<prompt>" [flags]
```

## Arguments

| Argument | Type | Required | Description |
| -------- | ---- | -------- | ----------- |
| `prompt` | string | Yes | Prompt to send to Antigravity |

## Flags

| Flag | Type | Required | Description |
| ---- | ---- | -------- | ----------- |
| `--add-dir` | string | No | Additional workspace directory to grant to Antigravity. Can be specified multiple times |
| `--cwd` | string | No | Working directory for the delegated Antigravity task |
| `--dry-run` | boolean | No | Print the command that would run without executing it. Default: `false` |
| `--json` | boolean | No | Print the stored job record as JSON. Default: `false` |
| `--map` | string | No | Prompt path mapping in host:agent form. Can be specified multiple times |
| `--sandbox` | boolean | No | Run Antigravity with sandboxing enabled. Default: `true` |
| `--timeout` | string | No | Maximum runtime for the one-shot Antigravity task. Default: `5m` |

## Command Documentation Authority

You must treat only the arguments, flags, options, aliases, and defaults documented in this file as supported for this command.
You must not infer or invent additional command-line options.

______________________________________________________________________

Parent: [`agy-agent`](agy-agent.md)

[Skill Overview](../SKILL.md)
