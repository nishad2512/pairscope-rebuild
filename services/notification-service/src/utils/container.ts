import "reflect-metadata";
import { container } from "tsyringe";
import { SmtpClient } from "@/clients/smtp.client";
import { readConfig } from "@/config/env";
import { SessionInviteConsumer } from "@/consumers/session-invite.consumer";
import type { INotificationConsumer } from "@/interfaces/consumer.interface";
import type { IInvitationEmailService } from "@/interfaces/invitation.interface";
import type { IMailTransport } from "@/interfaces/mail.interface";
import { InvitationEmailService } from "@/services/invitation-email.service";
import { notificationTokens } from "./injection-tokens";

export function registerNotificationDependencies() {
	container.registerInstance(notificationTokens.config, readConfig());
	container.registerSingleton<IMailTransport>(
		notificationTokens.mailTransport,
		SmtpClient,
	);
	container.registerSingleton<IInvitationEmailService>(
		notificationTokens.invitationEmailService,
		InvitationEmailService,
	);
	container.registerSingleton<INotificationConsumer>(
		notificationTokens.consumer,
		SessionInviteConsumer,
	);
	return container.resolve<INotificationConsumer>(notificationTokens.consumer);
}
