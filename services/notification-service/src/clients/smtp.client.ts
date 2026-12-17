import { createTransport, type Transporter } from "nodemailer";
import { inject, injectable } from "tsyringe";
import type { NotificationConfig } from "@/config/env";
import type { IMailTransport, MailMessage } from "@/interfaces/mail.interface";
import { notificationTokens } from "@/utils/injection-tokens";

@injectable()
export class SmtpClient implements IMailTransport {
	private readonly transport: Transporter;

	constructor(@inject(notificationTokens.config) config: NotificationConfig) {
		this.transport = createTransport(
			{
				host: config.SMTP_HOST,
				port: config.SMTP_PORT,
				secure: config.SMTP_PORT === 465,
				requireTLS:
					config.SMTP_REQUIRE_TLS === "true" && config.SMTP_PORT !== 465,
				auth: config.SMTP_USER
					? { user: config.SMTP_USER, pass: config.SMTP_PASS }
					: undefined,
				connectionTimeout: 5000,
				greetingTimeout: 5000,
				socketTimeout: 10000,
				disableFileAccess: true,
				disableUrlAccess: true,
			},
			{ from: config.SMTP_FROM },
		);
	}

	async send(message: MailMessage): Promise<void> {
		await this.transport.sendMail(message);
	}
}
