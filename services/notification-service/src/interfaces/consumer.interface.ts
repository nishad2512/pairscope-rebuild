export interface INotificationConsumer {
	run(signal: AbortSignal): Promise<void>;
}
