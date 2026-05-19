import { runCommand } from "./process";
import { commandToString, shellQuote } from "./util";

export function tmuxSessionName(jobId: string): string {
	return `agy-agent-${jobId}`.replaceAll(/[^A-Za-z0-9_-]/g, "-");
}

export function buildTmuxStartCommand(
	session: string,
	cwd: string,
	agyCommand: string[],
): string[] {
	return [
		"tmux",
		"new-session",
		"-d",
		"-s",
		session,
		"-c",
		cwd,
		commandToString(agyCommand),
	];
}

export function buildTmuxSendCommand(
	session: string,
	message: string,
): string[] {
	return ["tmux", "send-keys", "-t", session, message, "Enter"];
}

export function buildTmuxAttachCommand(session: string): string[] {
	return ["tmux", "attach-session", "-t", session];
}

export function buildTmuxKillCommand(session: string): string[] {
	return ["tmux", "kill-session", "-t", session];
}

export function displayTmuxCommand(command: string[]): string {
	if (command[0] !== "tmux") {
		return commandToString(command);
	}
	return command.map(shellQuote).join(" ");
}

export async function tmuxHasSession(session: string): Promise<boolean> {
	const result = await runCommand(["tmux", "has-session", "-t", session], {
		cwd: process.cwd(),
	});
	return result.exitCode === 0;
}
