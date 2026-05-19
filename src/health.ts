import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { runCommand } from "./process";
import { jobsRoot } from "./util";

export type HealthCheck = {
	name: string;
	ok: boolean;
	detail: string;
};

export async function collectHealth(): Promise<HealthCheck[]> {
	const checks: HealthCheck[] = [];
	checks.push(await binaryCheck("agy", ["--version"]));
	checks.push(await binaryCheck("tmux", ["-V"]));
	checks.push(await binaryCheck("bun", ["--version"]));
	checks.push(await writableStateCheck());
	checks.push(await agyHelpCheck());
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
