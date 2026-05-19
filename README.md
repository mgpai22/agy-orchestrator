# agy-orchestrator

`agy-orchestrator` gives Codex and Claude Code a small Crust-powered CLI for delegating work to the Antigravity CLI (`agy`).

The CLI binary is `agy-agent`. It has two execution modes:

- `start`: launch a steerable interactive Antigravity session in tmux.
- `run`: execute a fast one-shot `agy --print` task and capture the result.

Job state is stored outside the repo under `~/.agy-agent/jobs`.

## Setup

Install the latest released binary:

```bash
curl -fsSL https://raw.githubusercontent.com/mgpai22/agy-orchestrator/main/install.sh | bash
```

Install a specific tag:

```bash
curl -fsSL https://raw.githubusercontent.com/mgpai22/agy-orchestrator/main/install.sh | bash -s v0.1.0
```

The installer writes `agy-agent` to `~/.agy-agent/bin` by default. Override the install directory with `AGY_AGENT_INSTALL`.

Build from source:

```bash
bun install
bun run build
```

`bun run build` uses `crust build` to validate the Crust command tree and compile a standalone Linux x64 binary.

Use the built binary directly:

```bash
./dist/agy-agent health
```

Or use the source entrypoint while developing:

```bash
bun run src/cli.ts health
```

`health` runs a tiny headless `agy --print` probe. If it reports `agy auth`
as failed, run `agy` locally and complete the Google login flow before using
`agy-agent start` or `agy-agent run`.

The CLI also exposes Crust's generated help and version output:

```bash
agy-agent --help
agy-agent --version
```

## Spawn a Steerable Antigravity Worker

```bash
agy-agent start "Inspect this repo and propose the smallest fix for the failing tests" --cwd "$PWD"
```

The command prints the job id, tmux session name, and log path. Review the worker output:

```bash
agy-agent output <job-id> --tail 80
agy-agent show <job-id>
```

Send steering feedback:

```bash
agy-agent send <job-id> "Focus only on the parser bug. Do not refactor unrelated modules."
```

Attach manually when needed:

```bash
agy-agent attach <job-id>
```

Stop a worker:

```bash
agy-agent kill <job-id>
```

## Run a One-Shot Task

```bash
agy-agent run "Summarize the public API of this repo" --cwd "$PWD" --timeout 2m
```

For machine-readable orchestration:

```bash
agy-agent run "Return JSON with the likely failing test area" --json
```

## Workspace Access

Sandboxing is enabled by default. Add explicit folders when the worker needs more context:

```bash
agy-agent start "Compare the app and docs" --cwd "$PWD" --add-dir ../docs
```

Path maps add prompt context for agents that expect a different path layout:

```bash
agy-agent start "Use the mapped workspace path in your notes" --map "$PWD:/workspace"
```

`agy-agent` never passes `--dangerously-skip-permissions`.

## Development

```bash
bun run check
bun run check:ci
bun test
bun run check:types
bun run build
bun run build:all
bun run skills:generate
bun run skills:check
bun run src/cli.ts start --dry-run "test prompt"
bun run src/cli.ts run --dry-run "test prompt"
```

Install local Git hooks with `prek`:

```bash
prek install
```

Run the configured hooks manually:

```bash
prek run --all-files
prek run --stage pre-push --all-files
```

## Releases

Tagged releases publish standalone `agy-agent` binaries for the common Crust/Bun targets:

- `linux-x64-baseline`
- `linux-arm64`
- `darwin-x64`
- `darwin-arm64`
- `windows-x64-baseline`
- `windows-arm64`

Create a release by pushing a `v*` tag:

```bash
git tag v0.1.0
git push origin v0.1.0
```

The GitHub Actions workflow runs typecheck, tests, skill generation, `crust build` for all targets, packages release archives, writes `SHASUMS256.txt`, and uploads everything to the GitHub release.

## Install the Skill

This repo includes a Crust-generated Agent Skills bundle at `skills/agy-orchestrator`.

After the repo is published, install it with the Skills CLI:

```bash
npx skills add mgpai22/agy-orchestrator
```

List the skill from a local checkout:

```bash
npx skills add . --list
```

The installed skill expects `agy-agent` to be on `PATH`.

The CLI can also reconcile Crust-managed agent skills from the command tree:

```bash
agy-agent skill --help
agy-agent skill --all --scope global
```

Optional live smoke test:

```bash
AGY_AGENT_LIVE=1 bun test tests/live.test.ts
```
