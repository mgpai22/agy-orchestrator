import { describe, expect, test } from "bun:test";
import { runCommand } from "../src/process";

const shouldRun = process.env.AGY_AGENT_LIVE === "1";

describe.skipIf(!shouldRun)("live agy smoke", () => {
	test("agy --print captures output", async () => {
		const result = await runCommand(
			["agy", "--print", "--sandbox", "Return exactly: ok"],
			{
				cwd: process.cwd(),
				timeoutMs: 60_000,
			},
		);

		expect(result.exitCode).toBe(0);
		expect(result.stdout.toLowerCase()).toContain("ok");
	});
});
