import { cp, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { generateSkill } from "@crustjs/skills";
import pkg from "../package.json";
import { app } from "../src/cli";

const repoRoot = path.resolve(import.meta.dir, "..");
const tempDir = await mkdtemp(
	path.join(os.tmpdir(), "agy-orchestrator-skills-"),
);
const originalCwd = process.cwd();

try {
	process.chdir(tempDir);
	await generateSkill({
		command: app._node,
		meta: {
			name: "agy-orchestrator",
			description:
				"Use agy-agent to delegate work to Antigravity CLI workers, inspect job output, and steer interactive tmux-backed sessions.",
			version: pkg.version,
			compatibility:
				"Requires agy-agent on PATH and Antigravity CLI (agy) installed locally with Google login completed.",
			allowedTools: "Bash(agy-agent *)",
			instructions: [
				"Keep the current agent as the task owner. Treat Antigravity output as input to review, not as final truth.",
				"Prefer read-only prompts unless the user explicitly wants the Antigravity worker to edit files.",
				"If delegating edits, assign a narrow, disjoint file scope and tell the worker not to touch unrelated files.",
				"Continue local non-overlapping work while an interactive worker runs.",
				"Inspect worker output before acting on it. Verify claims against the local repo before applying conclusions.",
				"Use `--add-dir <path>` only when the worker truly needs another folder.",
			],
		},
		agents: ["codex"],
		scope: "project",
		installMode: "copy",
		force: true,
	});

	const generated = path.join(tempDir, ".crust", "skills", "agy-orchestrator");
	const destination = path.join(repoRoot, "skills", "agy-orchestrator");
	await rm(destination, { recursive: true, force: true });
	await cp(generated, destination, { recursive: true });
	console.log(`Generated ${path.relative(repoRoot, destination)}`);
} finally {
	process.chdir(originalCwd);
	await rm(tempDir, { recursive: true, force: true });
}
