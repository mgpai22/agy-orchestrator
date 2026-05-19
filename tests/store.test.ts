import { afterEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createJob, jobPaths, listJobs, readJob, writeJob } from "../src/store";
import type { JobRecord } from "../src/types";

let tempHome: string | undefined;
const originalHome = process.env.HOME;

async function useTempHome(): Promise<void> {
	tempHome = await mkdtemp(path.join(os.tmpdir(), "agy-agent-test-"));
	process.env.HOME = tempHome;
}

afterEach(async () => {
	process.env.HOME = originalHome;
	if (tempHome) {
		await rm(tempHome, { recursive: true, force: true });
		tempHome = undefined;
	}
});

describe("job store", () => {
	test("creates, reads, updates, and lists jobs", async () => {
		await useTempHome();
		const record: JobRecord = {
			id: "print-test",
			mode: "print",
			status: "running",
			prompt: "work",
			cwd: "/repo",
			addDirs: [],
			maps: [],
			sandbox: true,
			logFile: jobPaths("print-test").log,
			resultFile: jobPaths("print-test").result,
			command: ["agy", "--print", "work"],
			createdAt: "2026-05-19T00:00:00.000Z",
		};

		await createJob(record);
		expect(await readJob("print-test")).toEqual(record);

		record.status = "completed";
		await writeJob(record);
		expect((await readJob("print-test")).status).toBe("completed");
		expect((await listJobs()).map((job) => job.id)).toEqual(["print-test"]);
	});
});
