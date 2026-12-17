export const sessionInviteBinding = {
	exchange: "pairscope.notifications",
	queue: "notification.session-invite.send.v1",
	routingKey: "notification.session-invite.send.v1",
} as const;
