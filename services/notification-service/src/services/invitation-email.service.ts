import { setTimeout as delay } from "node:timers/promises";
import { inject, injectable } from "tsyringe";
import type { NotificationConfig } from "@/config/env";
import type {
	DeliveryResult,
	IInvitationEmailService,
	SessionInviteEvent,
} from "@/interfaces/invitation.interface";
import type { IMailTransport } from "@/interfaces/mail.interface";
import { notificationTokens } from "@/utils/injection-tokens";

function isTransient(error: unknown): boolean {
	if (!(error instanceof Error)) return false;
	const { responseCode, code } = error as Error & {
		responseCode?: number;
		code?: string;
	};
	if (responseCode !== undefined)
		return responseCode >= 400 && responseCode < 500;
	return code === "ECONNECTION" || code === "ETIMEDOUT" || code === "ESOCKET";
}

@injectable()
export class InvitationEmailService implements IInvitationEmailService {
	constructor(
		@inject(notificationTokens.mailTransport)
		private readonly mail: IMailTransport,
		@inject(notificationTokens.config)
		private readonly config: NotificationConfig,
	) {}

	async deliver(
		event: SessionInviteEvent,
		signal: AbortSignal,
	): Promise<DeliveryResult> {
		const expiresAt = Date.parse(event.expiresAt);
		const senderDomain = this.config.SMTP_FROM.split("@")[1];
		const message = {
			to: event.recipientEmail,
			subject: "You've been invited to a PairScope session",
			text: [
				`${event.inviterDisplayName} invited you to join ${event.sessionTitle} on PairScope.`,
				`Join the session: ${event.inviteUrl}`,
				`This single-use invitation expires at ${event.expiresAt} (UTC).`,
			].join("\n\n"),
			messageId: `<${event.eventId}@${senderDomain}>`,
		};

		for (const backoff of [1000, 3000, 0]) {
			signal.throwIfAborted();
			if (Date.now() >= expiresAt) return "expired";

			try {
				await this.mail.send(message);
				return "sent";
			} catch (error) {
				if (!backoff || !isTransient(error)) return "failed";
				if (Date.now() + backoff >= expiresAt) return "expired";
				await delay(backoff, undefined, { signal });
			}
		}
		return "failed";
	}
}
