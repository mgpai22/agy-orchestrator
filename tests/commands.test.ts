import { describe, expect, test } from "bun:test";
import { buildAgyInteractiveCommand, buildAgyPrintCommand } from "../src/agy";
import { buildTmuxStartCommand, tmuxSessionName } from "../src/tmux";

const base = {
	prompt: "review this",
	cwd: "/repo",
	addDirs: ["/docs"],
	maps: [],
	sandbox: true,
	dryRun: false,
};

describe("agy command builders", () => {
	test("builds one-shot print command with sandbox", () => {
		const command = buildAgyPrintCommand(base);

		expect(command).toEqual([
			"agy",
			"--print",
			"--sandbox",
			"--add-dir",
			"/docs",
			"review this",
		]);
		expect(command).not.toContain("--dangerously-skip-permissions");
	});

	test("builds interactive command with log file", () => {
		const command = buildAgyInteractiveCommand(base, "/tmp/output.log");

		expect(command.slice(0, 4)).toEqual([
			"agy",
			"--prompt-interactive",
			"--log-file",
			"/tmp/output.log",
		]);
		expect(command).toContain("--sandbox");
		expect(command).not.toContain("--dangerously-skip-permissions");
	});

	test("injects map context into prompt", () => {
		const command = buildAgyPrintCommand({
			...base,
			maps: [{ hostPath: "/repo", agentPath: "/workspace" }],
		});

		expect(command.at(-1)).toContain("/repo is available to you as /workspace");
		expect(command.at(-1)).toContain("review this");
	});
});

describe("tmux command builders", () => {
	test("builds stable tmux start command", () => {
		const session = tmuxSessionName("interactive-20260519-abcd");
		const command = buildTmuxStartCommand(session, "/repo", [
			"agy",
			"--print",
			"hello world",
		]);

		expect(session).toBe("agy-agent-interactive-20260519-abcd");
		expect(command.slice(0, 6)).toEqual([
			"tmux",
			"new-session",
			"-d",
			"-s",
			session,
			"-c",
		]);
		expect(command.at(-1)).toBe("agy --print 'hello world'");
	});
});
