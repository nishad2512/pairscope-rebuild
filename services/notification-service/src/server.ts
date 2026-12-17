import { registerNotificationDependencies } from "@/utils/container";

async function start(): Promise<void> {
	const consumer = registerNotificationDependencies();
	const shutdown = new AbortController();
	process.once("SIGINT", () => shutdown.abort());
	process.once("SIGTERM", () => shutdown.abort());
	await consumer.run(shutdown.signal);
}

start().catch((error: unknown) => {
	console.error(
		error instanceof Error
			? error.message
			: "Notification service failed to start",
	);
	process.exitCode = 1;
});
