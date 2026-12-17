import { setTimeout as delay } from "node:timers/promises";
import { type Channel, type ConsumeMessage, connect } from "amqplib";
import { inject, injectable } from "tsyringe";
import type { NotificationConfig } from "@/config/env";
import { sessionInviteBinding } from "@/config/rabbitmq";
import type { INotificationConsumer } from "@/interfaces/consumer.interface";
import type { IInvitationEmailService } from "@/interfaces/invitation.interface";
import { notificationTokens } from "@/utils/injection-tokens";
import { sessionInviteSchema } from "@/validators/invitation.validator";

function parseEvent(content: Buffer): unknown {
	try {
		return JSON.parse(content.toString("utf8"));
	} catch {
		return null;
	}
}

@injectable()
export class SessionInviteConsumer implements INotificationConsumer {
	constructor(
		@inject(notificationTokens.config)
		private readonly config: NotificationConfig,
		@inject(notificationTokens.invitationEmailService)
		private readonly email: IInvitationEmailService,
	) {}

	async run(signal: AbortSignal): Promise<void> {
		while (!signal.aborted) {
			try {
				await this.consume(signal);
			} catch {
				if (!signal.aborted) console.warn("Invitation queue connection failed");
			}
			if (!signal.aborted) {
				await delay(3000, undefined, { signal }).catch(() => {});
			}
		}
	}

	private async consume(signal: AbortSignal): Promise<void> {
		const connection = await connect(this.config.RABBITMQ_URL, {
			timeout: 5000,
		});
		connection.on("error", () => {});
		try {
			if (signal.aborted) return;
			const channel = await connection.createChannel();
			channel.on("error", () => {});

			const stopped = new AbortController();
			channel.once("close", () => stopped.abort());
			const deliverySignal = AbortSignal.any([signal, stopped.signal]);
			const { exchange, queue, routingKey } = sessionInviteBinding;
			await channel.assertExchange(exchange, "direct", { durable: true });
			await channel.assertQueue(queue, { durable: true });
			await channel.bindQueue(queue, exchange, routingKey);
			await channel.prefetch(1);

			let active: Promise<void> | undefined;
			const { consumerTag } = await channel.consume(
				queue,
				(message) => {
					if (!message) {
						stopped.abort();
						return;
					}
					active = this.handle(channel, message, deliverySignal).catch(() => {
						stopped.abort();
					});
				},
				{ noAck: false },
			);
			console.info("Listening for session invitation emails");

			await new Promise<void>((resolve) => {
				if (deliverySignal.aborted) resolve();
				else
					deliverySignal.addEventListener("abort", () => resolve(), {
						once: true,
					});
			});
			await channel.cancel(consumerTag).catch(() => {});
			await active;
		} finally {
			await connection.close().catch(() => {});
		}
	}

	private async handle(
		channel: Channel,
		message: ConsumeMessage,
		signal: AbortSignal,
	): Promise<void> {
		const event = sessionInviteSchema.safeParse(parseEvent(message.content));
		if (!event.success) {
			console.warn("Discarded an invalid session invitation event");
			channel.ack(message);
			return;
		}

		const result = await this.email.deliver(event.data, signal);
		if (result === "failed")
			console.warn("Session invitation email failed", event.data.eventId);
		channel.ack(message);
	}
}
