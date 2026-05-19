import { constants } from "node:fs";
import { access, mkdir } from "node:fs/promises";
import path from "node:path";

export function nowIso(): string {
	return new Date().toISOString();
}

export function stateRoot(): string {
	const home = process.env.HOME;
	if (!home) {
		throw new Error("HOME is not set");
	}
	return path.join(home, ".agy-agent");
}

export function jobsRoot(): string {
	return path.join(stateRoot(), "jobs");
}

export async function ensureDir(dir: string): Promise<void> {
	await mkdir(dir, { recursive: true });
}

export async function exists(filePath: string): Promise<boolean> {
	try {
		await access(filePath, constants.F_OK);
		return true;
	} catch {
		return false;
	}
}

export function parseDuration(value: string): number {
	const match = value.match(/^(\d+)(ms|s|m)?$/);
	if (!match) {
		throw new Error(`Invalid duration: ${value}`);
	}
	const amount = Number(match[1]);
	const unit = match[2] ?? "ms";
	if (unit === "ms") return amount;
	if (unit === "s") return amount * 1000;
	return amount * 60_000;
}

export function shellQuote(value: string): string {
	if (/^[A-Za-z0-9_/:=.,@%+-]+$/.test(value)) {
		return value;
	}
	return `'${value.replaceAll("'", "'\\''")}'`;
}

export function commandToString(command: string[]): string {
	return command.map(shellQuote).join(" ");
}

export function formatAge(iso: string): string {
	const ms = Date.now() - new Date(iso).getTime();
	if (ms < 60_000) return `${Math.max(0, Math.round(ms / 1000))}s`;
	if (ms < 3_600_000) return `${Math.round(ms / 60_000)}m`;
	return `${Math.round(ms / 3_600_000)}h`;
}
