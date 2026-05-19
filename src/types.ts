export type JobMode = "interactive" | "print";
export type JobStatus = "running" | "completed" | "failed" | "killed";

export type PathMap = {
	hostPath: string;
	agentPath: string;
};

export type JobRecord = {
	id: string;
	mode: JobMode;
	status: JobStatus;
	prompt: string;
	cwd: string;
	addDirs: string[];
	maps: PathMap[];
	sandbox: boolean;
	tmuxSession?: string;
	logFile: string;
	resultFile?: string;
	exitCode?: number | null;
	error?: string;
	command: string[];
	createdAt: string;
	startedAt?: string;
	completedAt?: string;
	durationMs?: number;
};

export type CommonOptions = {
	prompt: string;
	cwd: string;
	addDirs: string[];
	maps: PathMap[];
	sandbox: boolean;
	dryRun: boolean;
};

export type RunOptions = CommonOptions & {
	timeoutMs: number;
	json: boolean;
};

export type StartOptions = CommonOptions;
