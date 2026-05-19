import type { CommonOptions } from "./types";

export function promptWithMaps(
	prompt: string,
	maps: CommonOptions["maps"],
): string {
	if (maps.length === 0) {
		return prompt;
	}

	const lines = maps.map(
		(map) => `- ${map.hostPath} is available to you as ${map.agentPath}`,
	);
	return [
		"Path mapping context for this delegated task:",
		...lines,
		"",
		prompt,
	].join("\n");
}

export function buildAgyPrintCommand(options: CommonOptions): string[] {
	const command = ["agy", "--print"];
	addWorkspaceFlags(command, options);
	command.push(promptWithMaps(options.prompt, options.maps));
	return command;
}

export function buildAgyInteractiveCommand(
	options: CommonOptions,
	logFile: string,
): string[] {
	const command = ["agy", "--prompt-interactive", "--log-file", logFile];
	addWorkspaceFlags(command, options);
	command.push(promptWithMaps(options.prompt, options.maps));
	return command;
}

function addWorkspaceFlags(command: string[], options: CommonOptions): void {
	if (options.sandbox) {
		command.push("--sandbox");
	}

	for (const dir of options.addDirs) {
		command.push("--add-dir", dir);
	}
}
