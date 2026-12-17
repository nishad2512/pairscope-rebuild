export interface MailMessage {
	to: string;
	subject: string;
	text: string;
	messageId: string;
}

export interface IMailTransport {
	send(message: MailMessage): Promise<void>;
}
