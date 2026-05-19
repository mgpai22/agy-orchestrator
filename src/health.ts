import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { type CommandResult, runCommand } from "./process";
import { jobsRoot } from "./util";

export type HealthCheck = {
	name: string;
	ok: boolean;
	detail: string;
};

type CommandRunner = (
	command: string[],
	options: { cwd: string; timeoutMs?: number },
) => Promise<CommandResult>;

export async function collectHealth(): Promise<HealthCheck[]> {
	const checks: HealthCheck[] = [];
	checks.push(await binaryCheck("agy", ["--version"]));
	checks.push(await binaryCheck("tmux", ["-V"]));
	checks.push(await binaryCheck("bun", ["--version"]));
	checks.push(await writableStateCheck());
	checks.push(await agyHelpCheck());
	checks.push(await agyAuthCheck());
	return checks;
}

async function binaryCheck(name: string, args: string[]): Promise<HealthCheck> {
	try {
		const result = await runCommand([name, ...args], {
			cwd: process.cwd(),
			timeoutMs: 10_000,
		});
		const output =
			`${result.stdout}${result.stderr}`.trim().split("\n")[0] ?? "";
		return {
			name,
			ok: result.exitCode === 0,
			detail: output || `exit ${result.exitCode}`,
		};
	} catch (error) {
		return {
			name,
			ok: false,
			detail: error instanceof Error ? error.message : String(error),
		};
	}
}

async function writableStateCheck(): Promise<HealthCheck> {
	try {
		await mkdir(jobsRoot(), { recursive: true });
		const probe = path.join(jobsRoot(), ".healthcheck");
		await writeFile(probe, "ok\n");
		await access(probe);
		return { name: "state", ok: true, detail: jobsRoot() };
	} catch (error) {
		return {
			name: "state",
			ok: false,
			detail: error instanceof Error ? error.message : String(error),
		};
	}
}

async function agyHelpCheck(): Promise<HealthCheck> {
	try {
		const result = await runCommand(["agy", "--help"], {
			cwd: process.cwd(),
			timeoutMs: 10_000,
		});
		const help = `${result.stdout}${result.stderr}`;
		const required = [
			"--print",
			"--prompt-interactive",
			"--add-dir",
			"--sandbox",
			"--log-file",
		];
		const missing = required.filter((flag) => !help.includes(flag));
		return {
			name: "agy capabilities",
			ok: result.exitCode === 0 && missing.length === 0,
			detail:
				missing.length === 0
					? required.join(", ")
					: `missing: ${missing.join(", ")}`,
		};
	} catch (error) {
		return {
			name: "agy capabilities",
			ok: false,
			detail: error instanceof Error ? error.message : String(error),
		};
	}
}

export async function agyAuthCheck(
	commandRunner: CommandRunner = runCommand,
): Promise<HealthCheck> {
	try {
		await mkdir(jobsRoot(), { recursive: true });
		const result = await commandRunner(
			[
				"agy",
				"--print",
				"--sandbox",
				"--print-timeout",
				"20s",
				"Return exactly: ok",
			],
			{
				cwd: jobsRoot(),
				timeoutMs: 45_000,
			},
		);
		const output = `${result.stdout}${result.stderr}`;
		if (isAuthPrompt(output)) {
			return {
				name: "agy auth",
				ok: false,
				detail: "not logged in; run `agy` locally and complete Google login",
			};
		}
		if (result.timedOut) {
			return {
				name: "agy auth",
				ok: false,
				detail: "headless prompt timed out; run `agy` locally to verify login",
			};
		}
		if (result.exitCode !== 0) {
			return {
				name: "agy auth",
				ok: false,
				detail: summarizeOutput(output) || `exit ${result.exitCode}`,
			};
		}
		if (!output.toLowerCase().includes("ok")) {
			return {
				name: "agy auth",
				ok: false,
				detail: `unexpected headless response: ${summarizeOutput(output)}`,
			};
		}
		return {
			name: "agy auth",
			ok: true,
			detail: "headless prompt completed",
		};
	} catch (error) {
		return {
			name: "agy auth",
			ok: false,
			detail: error instanceof Error ? error.message : String(error),
		};
	}
}

function isAuthPrompt(output: string): boolean {
	return [
		"Authentication required",
		"Waiting for authentication",
		"authorization code",
		"authentication timed out",
	].some((marker) => output.includes(marker));
}

function summarizeOutput(output: string): string {
	return (
		output
			.split("\n")
			.map((line) => line.trim())
			.find((line) => line && !line.startsWith("http")) ?? ""
	);
}
