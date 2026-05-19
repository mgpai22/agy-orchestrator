import { describe, expect, test } from "bun:test";
import { agyAuthCheck } from "../src/health";
import type { CommandResult } from "../src/process";

function result(values: Partial<CommandResult>): CommandResult {
	return {
		exitCode: 0,
		stdout: "",
		stderr: "",
		timedOut: false,
		...values,
	};
}

describe("health checks", () => {
	test("treats the agy authentication prompt as not logged in", async () => {
		const check = await agyAuthCheck(async () =>
			result({
				stdout:
					"Authentication required. Please visit the URL to log in:\nWaiting for authentication (timeout 30s)...",
			}),
		);

		expect(check).toEqual({
			name: "agy auth",
			ok: false,
			detail: "not logged in; run `agy` locally and complete Google login",
		});
	});

	test("accepts a successful headless agy prompt", async () => {
		const check = await agyAuthCheck(async () =>
			result({
				stdout: "ok\n",
			}),
		);

		expect(check).toEqual({
			name: "agy auth",
			ok: true,
			detail: "headless prompt completed",
		});
	});
});
