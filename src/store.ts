import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { JobMode, JobRecord } from "./types";
import { ensureDir, exists, jobsRoot, nowIso } from "./util";

export type JobPaths = {
	dir: string;
	json: string;
	prompt: string;
	log: string;
	result: string;
};

export function jobPaths(id: string): JobPaths {
	const dir = path.join(jobsRoot(), id);
	return {
		dir,
		json: path.join(dir, "job.json"),
		prompt: path.join(dir, "prompt.txt"),
		log: path.join(dir, "output.log"),
		result: path.join(dir, "result.txt"),
	};
}

export function createJobId(mode: JobMode): string {
	const stamp = new Date()
		.toISOString()
		.replaceAll(/[-:.TZ]/g, "")
		.slice(0, 14);
	const random = crypto.randomUUID().slice(0, 8);
	return `${mode}-${stamp}-${random}`;
}

export async function createJob(record: JobRecord): Promise<JobRecord> {
	const paths = jobPaths(record.id);
	await mkdir(paths.dir, { recursive: true });
	await writeFile(paths.prompt, record.prompt);
	await writeJob(record);
	return record;
}

export async function writeJob(record: JobRecord): Promise<void> {
	const paths = jobPaths(record.id);
	await ensureDir(paths.dir);
	await writeFile(paths.json, `${JSON.stringify(record, null, 2)}\n`);
}

export async function readJob(id: string): Promise<JobRecord> {
	const filePath = jobPaths(id).json;
	if (!(await exists(filePath))) {
		throw new Error(`Unknown job: ${id}`);
	}
	return JSON.parse(await readFile(filePath, "utf8")) as JobRecord;
}

export async function listJobs(): Promise<JobRecord[]> {
	await ensureDir(jobsRoot());
	const entries = await readdir(jobsRoot(), { withFileTypes: true });
	const records: JobRecord[] = [];
	for (const entry of entries) {
		if (!entry.isDirectory()) continue;
		try {
			records.push(await readJob(entry.name));
		} catch {
			// Ignore partial job directories.
		}
	}
	return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function cleanFinishedJobs(): Promise<number> {
	const jobs = await listJobs();
	let removed = 0;
	for (const job of jobs) {
		if (
			job.status === "completed" ||
			job.status === "failed" ||
			job.status === "killed"
		) {
			await rm(jobPaths(job.id).dir, { recursive: true, force: true });
			removed += 1;
		}
	}
	return removed;
}

export function newBaseRecord(
	mode: JobMode,
	values: Omit<JobRecord, "id" | "mode" | "status" | "createdAt">,
): JobRecord {
	return {
		...values,
		id: createJobId(mode),
		mode,
		status: "running",
		createdAt: nowIso(),
	};
}
