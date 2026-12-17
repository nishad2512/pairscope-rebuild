export const notificationTokens = {
	config: Symbol("NotificationConfig"),
	mailTransport: Symbol("MailTransport"),
	invitationEmailService: Symbol("InvitationEmailService"),
	consumer: Symbol("NotificationConsumer"),
} as const;
