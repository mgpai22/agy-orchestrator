import { describe, expect, test } from "bun:test";
import { runCommand } from "../src/process";

const cli = ["bun", "run", "src/cli.ts"];
const cwd = new URL("..", import.meta.url).pathname;

describe("Crust CLI", () => {
	test("prints Crust help with core commands", async () => {
		const result = await runCommand([...cli, "--help"], { cwd });

		expect(result.exitCode).toBe(0);
		expect(result.stdout).toContain(
			"agy-agent - Delegate work to Antigravity CLI workers",
		);
		expect(result.stdout).toContain("start");
		expect(result.stdout).toContain("skill");
	});

	test("builds start dry-run command with safe defaults", async () => {
		const result = await runCommand([...cli, "start", "do work", "--dry-run"], {
			cwd,
		});

		expect(result.exitCode).toBe(0);
		expect(result.stdout).toContain("tmux new-session");
		expect(result.stdout).toContain("agy --prompt-interactive");
		expect(result.stdout).toContain("--sandbox");
		expect(result.stdout).not.toContain("--dangerously-skip-permissions");
	});

	test("builds run dry-run command with safe defaults", async () => {
		const result = await runCommand(
			[...cli, "run", "quick task", "--dry-run"],
			{ cwd },
		);

		expect(result.exitCode).toBe(0);
		expect(result.stdout.trim()).toBe("agy --print --sandbox 'quick task'");
	});

	test("supports no-sandbox and repeated add-dir flags", async () => {
		const result = await runCommand(
			[
				...cli,
				"run",
				"quick task",
				"--dry-run",
				"--no-sandbox",
				"--add-dir",
				"../agy-orchestrator",
			],
			{ cwd },
		);

		expect(result.exitCode).toBe(0);
		expect(result.stdout).not.toContain("--sandbox");
		expect(result.stdout).toContain("--add-dir");
	});

	test("does not show workspace flags on commands that do not use them", async () => {
		for (const command of ["send", "health"]) {
			const result = await runCommand([...cli, command, "--help"], { cwd });

			expect(result.exitCode).toBe(0);
			expect(result.stdout).not.toContain("--cwd");
			expect(result.stdout).not.toContain("--add-dir");
			expect(result.stdout).not.toContain("--map");
			expect(result.stdout).not.toContain("--sandbox");
			expect(result.stdout).not.toContain("--dry-run");
		}
	});
});
