import { connect } from "amqplib";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

interface SessionInviteEvent {
	eventId: string;
	inviteId: string;
	recipientEmail: string;
	inviteUrl: string;
	expiresAt: string;
	sessionTitle: string;
	inviterDisplayName: string;
}

export interface ISessionInvitePublisher {
	send(event: SessionInviteEvent): Promise<void>;
}

export class SessionInvitePublisher implements ISessionInvitePublisher {
	async send(event: SessionInviteEvent): Promise<void> {
		const url = process.env.RABBITMQ_URL;
		if (!url)
			throw new AppError(
				StatusCode.ServiceUnavailable,
				"Invitation delivery is unavailable",
			);

		try {
			const connection = await connect(url, { timeout: 3000 });
			connection.on("error", () => {});
			try {
				const exchange = "pairscope.notifications";
				const channel = await connection.createConfirmChannel();
				channel.on("error", () => {});
				await channel.assertExchange(exchange, "direct", { durable: true });
				const ttl = Date.parse(event.expiresAt) - Date.now();
				if (ttl <= 0) throw new Error("Invitation expired");

				let returned = false;
				channel.on("return", () => {
					returned = true;
				});
				channel.publish(
					exchange,
					"notification.session-invite.send.v1",
					Buffer.from(JSON.stringify(event)),
					{
						contentType: "application/json",
						messageId: event.eventId,
						expiration: String(ttl),
						mandatory: true,
						persistent: true,
					},
				);
				await channel.waitForConfirms();
				if (returned) throw new Error("Invitation was unroutable");
			} finally {
				await connection.close().catch(() => {});
			}
		} catch {
			throw new AppError(
				StatusCode.ServiceUnavailable,
				"Invitation delivery is unavailable",
			);
		}
	}
}
