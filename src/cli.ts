#!/usr/bin/env bun
import { spawn } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Crust } from "@crustjs/core";
import { didYouMeanPlugin, helpPlugin, versionPlugin } from "@crustjs/plugins";
import { annotate, skillPlugin } from "@crustjs/skills";
import pkg from "../package.json";
import { buildAgyInteractiveCommand, buildAgyPrintCommand } from "./agy";
import { collectHealth } from "./health";
import { runCommand } from "./process";
import {
	cleanFinishedJobs,
	createJob,
	jobPaths,
	listJobs,
	newBaseRecord,
	readJob,
	writeJob,
} from "./store";
import {
	buildTmuxAttachCommand,
	buildTmuxKillCommand,
	buildTmuxSendCommand,
	buildTmuxStartCommand,
	displayTmuxCommand,
	tmuxHasSession,
	tmuxSessionName,
} from "./tmux";
import type {
	CommonOptions,
	JobRecord,
	RunOptions,
	StartOptions,
} from "./types";
import { commandToString, formatAge, nowIso, parseDuration } from "./util";

type RootFlags = {
	cwd: string | undefined;
	"add-dir": string[] | undefined;
	map: string[] | undefined;
	sandbox: boolean;
	"dry-run": boolean;
};

const root = new Crust("agy-agent")
	.meta({
		description: "Delegate work to Antigravity CLI workers",
	})
	.flags({
		cwd: {
			type: "string",
			description: "Working directory for the delegated Antigravity task",
			inherit: true,
		},
		"add-dir": {
			type: "string",
			multiple: true,
			description: "Additional workspace directory to grant to Antigravity",
			inherit: true,
		},
		map: {
			type: "string",
			multiple: true,
			description: "Prompt path mapping in host:agent form",
			inherit: true,
		},
		sandbox: {
			type: "boolean",
			description: "Run Antigravity with sandboxing enabled",
			default: true,
			inherit: true,
		},
		"dry-run": {
			type: "boolean",
			description: "Print the command that would run without executing it",
			default: false,
			inherit: true,
		},
	} as const)
	.use(versionPlugin(pkg.version))
	.use(helpPlugin())
	.use(didYouMeanPlugin())
	.use(
		skillPlugin({
			version: pkg.version,
			instructions: [
				"Use agy-agent to delegate bounded work to Antigravity while the current agent remains responsible for review, integration, and final decisions.",
				"Prefer read-only prompts unless the user explicitly wants the Antigravity worker to edit files.",
				"Inspect worker output before acting on it; verify claims against the local repo before applying conclusions.",
			],
		}),
	);

export const startCommand = annotate(
	root
		.sub("start")
		.meta({
			description: "Start a steerable interactive Antigravity session in tmux",
			usage: 'agy-agent start "<prompt>" [flags]',
		})
		.args([
			{
				name: "prompt",
				type: "string",
				description: "Initial prompt to send to Antigravity",
				required: true,
			},
		] as const)
		.run(async ({ args, flags }) => {
			process.exitCode = await start(toStartOptions(args.prompt, flags));
		}),
	[
		"Use for longer investigations or tasks that need follow-up steering.",
		"Review output with `agy-agent output <job-id> --tail 160` before trusting the worker.",
	],
);

export const runCommandNode = annotate(
	root
		.sub("run")
		.meta({
			description: "Run a one-shot Antigravity task with agy --print",
			usage: 'agy-agent run "<prompt>" [flags]',
		})
		.args([
			{
				name: "prompt",
				type: "string",
				description: "Prompt to send to Antigravity",
				required: true,
			},
		] as const)
		.flags({
			timeout: {
				type: "string",
				description: "Maximum runtime for the one-shot Antigravity task",
				default: "5m",
			},
			json: {
				type: "boolean",
				description: "Print the stored job record as JSON",
				default: false,
			},
		} as const)
		.run(async ({ args, flags }) => {
			process.exitCode = await runPrint({
				...toCommonOptions(args.prompt, flags),
				timeoutMs: parseDuration(flags.timeout),
				json: flags.json,
			});
		}),
	[
		"Use for short tasks where a single response is enough.",
		"Use `--json` when another agent or script needs the stored job metadata.",
	],
);

export const sendCommand = root
	.sub("send")
	.meta({
		description: "Send steering feedback to a running interactive job",
		usage: 'agy-agent send <job-id> "<message>"',
	})
	.args([
		{
			name: "job-id",
			type: "string",
			description: "Interactive job id",
			required: true,
		},
		{
			name: "message",
			type: "string",
			description: "Feedback or next instruction",
			variadic: true,
			required: true,
		},
	] as const)
	.run(async ({ args }) => {
		process.exitCode = await send(args["job-id"], args.message.join(" "));
	});

export const jobsCommand = root
	.sub("jobs")
	.meta({ description: "List known Antigravity jobs" })
	.flags({
		json: {
			type: "boolean",
			description: "Print jobs as JSON",
			default: false,
		},
	} as const)
	.run(async ({ flags }) => {
		process.exitCode = await jobs(flags.json);
	});

export const showCommand = root
	.sub("show")
	.meta({ description: "Show one job record" })
	.args([
		{
			name: "job-id",
			type: "string",
			description: "Job id",
			required: true,
		},
	] as const)
	.flags({
		json: {
			type: "boolean",
			description: "Print job as JSON",
			default: false,
		},
	} as const)
	.run(async ({ args, flags }) => {
		process.exitCode = await show(args["job-id"], flags.json);
	});

export const outputCommand = root
	.sub("output")
	.meta({ description: "Print captured output for a job" })
	.args([
		{
			name: "job-id",
			type: "string",
			description: "Job id",
			required: true,
		},
	] as const)
	.flags({
		tail: {
			type: "number",
			description: "Only print the last N lines",
		},
	} as const)
	.run(async ({ args, flags }) => {
		process.exitCode = await output(args["job-id"], flags.tail);
	});

export const attachCommand = root
	.sub("attach")
	.meta({ description: "Attach to an interactive job's tmux session" })
	.args([
		{
			name: "job-id",
			type: "string",
			description: "Interactive job id",
			required: true,
		},
	] as const)
	.run(async ({ args }) => {
		process.exitCode = await attach(args["job-id"]);
	});

export const killCommand = root
	.sub("kill")
	.meta({ description: "Kill an interactive job's tmux session" })
	.args([
		{
			name: "job-id",
			type: "string",
			description: "Interactive job id",
			required: true,
		},
	] as const)
	.run(async ({ args }) => {
		process.exitCode = await kill(args["job-id"]);
	});

export const cleanCommand = root
	.sub("clean")
	.meta({ description: "Remove completed, failed, and killed job records" })
	.run(async () => {
		process.exitCode = await clean();
	});

export const healthCommand = root
	.sub("health")
	.meta({
		description: "Check agy-agent dependencies and Antigravity capabilities",
	})
	.run(async () => {
		process.exitCode = await health();
	});

export const app = root
	.command(startCommand)
	.command(runCommandNode)
	.command(sendCommand)
	.command(jobsCommand)
	.command(showCommand)
	.command(outputCommand)
	.command(attachCommand)
	.command(killCommand)
	.command(cleanCommand)
	.command(healthCommand);

export default app;

function toCommonOptions(prompt: string, flags: RootFlags): CommonOptions {
	const cwd = path.resolve(flags.cwd ?? process.cwd());
	return {
		prompt,
		cwd,
		addDirs: (flags["add-dir"] ?? []).map((dir) => path.resolve(cwd, dir)),
		maps: (flags.map ?? []).map(parseMap),
		sandbox: flags.sandbox,
		dryRun: flags["dry-run"],
	};
}

function toStartOptions(prompt: string, flags: RootFlags): StartOptions {
	return toCommonOptions(prompt, flags);
}

function parseMap(value: string): { hostPath: string; agentPath: string } {
	const separator = value.indexOf(":");
	if (separator <= 0 || separator === value.length - 1) {
		throw new Error(`Invalid --map value: ${value}`);
	}
	return {
		hostPath: value.slice(0, separator),
		agentPath: value.slice(separator + 1),
	};
}

async function start(options: StartOptions): Promise<number> {
	const id = newBaseRecord("interactive", {
		prompt: options.prompt,
		cwd: options.cwd,
		addDirs: options.addDirs,
		maps: options.maps,
		sandbox: options.sandbox,
		logFile: "",
		command: [],
	}).id;
	const paths = jobPaths(id);
	const session = tmuxSessionName(id);
	const agyCommand = buildAgyInteractiveCommand(options, paths.log);
	const tmuxCommand = buildTmuxStartCommand(session, options.cwd, agyCommand);

	if (options.dryRun) {
		console.log(displayTmuxCommand(tmuxCommand));
		return 0;
	}

	const job = await createJob({
		id,
		mode: "interactive",
		status: "running",
		prompt: options.prompt,
		cwd: options.cwd,
		addDirs: options.addDirs,
		maps: options.maps,
		sandbox: options.sandbox,
		tmuxSession: session,
		logFile: paths.log,
		command: agyCommand,
		createdAt: nowIso(),
		startedAt: nowIso(),
	});

	const result = await runCommand(tmuxCommand, {
		cwd: options.cwd,
		timeoutMs: 10_000,
	});
	if (result.exitCode !== 0) {
		job.status = "failed";
		job.exitCode = result.exitCode;
		job.error = result.stderr || result.stdout || "tmux launch failed";
		job.completedAt = nowIso();
		await writeJob(job);
		console.error(job.error);
		return result.exitCode ?? 1;
	}

	console.log(`started ${job.id}`);
	console.log(`session ${session}`);
	console.log(`log ${paths.log}`);
	return 0;
}

async function runPrint(options: RunOptions): Promise<number> {
	const id = newBaseRecord("print", {
		prompt: options.prompt,
		cwd: options.cwd,
		addDirs: options.addDirs,
		maps: options.maps,
		sandbox: options.sandbox,
		logFile: "",
		command: [],
	}).id;
	const paths = jobPaths(id);
	const command = buildAgyPrintCommand(options);

	if (options.dryRun) {
		if (options.json) {
			console.log(
				JSON.stringify(
					{ command, cwd: options.cwd, timeoutMs: options.timeoutMs },
					null,
					2,
				),
			);
		} else {
			console.log(commandToString(command));
		}
		return 0;
	}

	const startedAt = nowIso();
	const job = await createJob({
		id,
		mode: "print",
		status: "running",
		prompt: options.prompt,
		cwd: options.cwd,
		addDirs: options.addDirs,
		maps: options.maps,
		sandbox: options.sandbox,
		logFile: paths.log,
		resultFile: paths.result,
		command,
		createdAt: startedAt,
		startedAt,
	});

	const started = Date.now();
	const result = await runCommand(command, {
		cwd: options.cwd,
		timeoutMs: options.timeoutMs,
	});
	const durationMs = Date.now() - started;
	const outputText = [
		result.stdout ? `STDOUT\n${result.stdout}` : "",
		result.stderr ? `STDERR\n${result.stderr}` : "",
	]
		.filter(Boolean)
		.join("\n\n");

	await writeFile(paths.log, outputText);
	await writeFile(paths.result, result.stdout);
	job.exitCode = result.exitCode;
	job.durationMs = durationMs;
	job.completedAt = nowIso();
	job.status =
		result.exitCode === 0 && !result.timedOut ? "completed" : "failed";
	if (result.timedOut) {
		job.error = `timed out after ${options.timeoutMs}ms`;
	} else if (result.exitCode !== 0) {
		job.error = result.stderr || `agy exited ${result.exitCode}`;
	}
	await writeJob(job);

	if (options.json) {
		console.log(JSON.stringify(job, null, 2));
	} else {
		process.stdout.write(result.stdout);
		if (result.stderr) process.stderr.write(result.stderr);
		console.error(`\njob ${job.id} ${job.status} in ${durationMs}ms`);
	}
	return result.exitCode ?? 1;
}

async function send(jobId: string, message: string): Promise<number> {
	const job = await refreshJob(await readJob(jobId));
	if (job.mode !== "interactive" || !job.tmuxSession) {
		throw new Error(`${jobId} is not an interactive job`);
	}
	if (job.status !== "running") {
		throw new Error(`${jobId} is ${job.status}`);
	}
	const result = await runCommand(
		buildTmuxSendCommand(job.tmuxSession, message),
		{ cwd: job.cwd, timeoutMs: 10_000 },
	);
	if (result.exitCode !== 0) {
		process.stderr.write(result.stderr || result.stdout);
		return result.exitCode ?? 1;
	}
	console.log(`sent to ${job.id}`);
	return 0;
}

async function jobs(json: boolean): Promise<number> {
	const records = await Promise.all((await listJobs()).map(refreshJob));
	if (json) {
		console.log(JSON.stringify(records, null, 2));
		return 0;
	}
	if (records.length === 0) {
		console.log("no jobs");
		return 0;
	}
	for (const job of records) {
		const age = formatAge(job.createdAt);
		console.log(`${job.id}\t${job.status}\t${job.mode}\t${age}\t${job.cwd}`);
	}
	return 0;
}

async function show(jobId: string, json: boolean): Promise<number> {
	const job = await refreshJob(await readJob(jobId));
	if (json) {
		console.log(JSON.stringify(job, null, 2));
		return 0;
	}
	console.log(`id: ${job.id}`);
	console.log(`status: ${job.status}`);
	console.log(`mode: ${job.mode}`);
	console.log(`cwd: ${job.cwd}`);
	console.log(`sandbox: ${job.sandbox}`);
	if (job.tmuxSession) console.log(`session: ${job.tmuxSession}`);
	console.log(`log: ${job.logFile}`);
	console.log(`command: ${commandToString(job.command)}`);
	if (job.error) console.log(`error: ${job.error}`);
	return 0;
}

async function output(jobId: string, tail?: number): Promise<number> {
	const job = await refreshJob(await readJob(jobId));
	const file = job.logFile || jobPaths(job.id).log;
	const text = await readFile(file, "utf8").catch(() => "");
	const lines =
		tail && tail > 0 ? text.split("\n").slice(-tail).join("\n") : text;
	process.stdout.write(lines);
	if (lines && !lines.endsWith("\n")) process.stdout.write("\n");
	return 0;
}

async function attach(jobId: string): Promise<number> {
	const job = await refreshJob(await readJob(jobId));
	if (!job.tmuxSession) {
		throw new Error(`${jobId} has no tmux session`);
	}
	return spawnInherit(buildTmuxAttachCommand(job.tmuxSession), job.cwd);
}

async function kill(jobId: string): Promise<number> {
	const job = await refreshJob(await readJob(jobId));
	if (!job.tmuxSession) {
		throw new Error(`${jobId} has no tmux session`);
	}
	const result = await runCommand(buildTmuxKillCommand(job.tmuxSession), {
		cwd: job.cwd,
		timeoutMs: 10_000,
	});
	if (
		result.exitCode !== 0 &&
		!(result.stderr + result.stdout).includes("can't find session")
	) {
		process.stderr.write(result.stderr || result.stdout);
		return result.exitCode ?? 1;
	}
	job.status = "killed";
	job.completedAt = nowIso();
	await writeJob(job);
	console.log(`killed ${job.id}`);
	return 0;
}

async function clean(): Promise<number> {
	const count = await cleanFinishedJobs();
	console.log(`removed ${count} finished job${count === 1 ? "" : "s"}`);
	return 0;
}

async function health(): Promise<number> {
	const checks = await collectHealth();
	for (const check of checks) {
		console.log(`${check.ok ? "ok" : "fail"}\t${check.name}\t${check.detail}`);
	}
	return checks.every((check) => check.ok) ? 0 : 1;
}

async function refreshJob(job: JobRecord): Promise<JobRecord> {
	if (
		job.mode === "interactive" &&
		job.status === "running" &&
		job.tmuxSession
	) {
		const running = await tmuxHasSession(job.tmuxSession);
		if (!running) {
			job.status = "completed";
			job.completedAt = job.completedAt ?? nowIso();
			await writeJob(job);
		}
	}
	return job;
}

function spawnInherit(command: string[], cwd: string): Promise<number> {
	return new Promise((resolve, reject) => {
		const child = spawn(command[0], command.slice(1), {
			cwd,
			stdio: "inherit",
		});
		child.on("error", reject);
		child.on("close", (code) => resolve(code ?? 1));
	});
}

if (import.meta.main) {
	await app.execute();
}
