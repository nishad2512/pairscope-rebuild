import { z } from "zod";

export const sessionInviteSchema = z.strictObject({
	eventId: z.uuid(),
	inviteId: z.uuid(),
	recipientEmail: z.email(),
	inviteUrl: z.url({ protocol: /^https?$/ }).refine((value) => {
		const url = new URL(value);
		return (
			url.pathname === "/join" &&
			/^#token=[A-Za-z0-9_-]{43}$/.test(url.hash) &&
			!url.username &&
			!url.password &&
			!url.search
		);
	}),
	expiresAt: z.iso.datetime(),
	sessionTitle: z.string().min(1),
	inviterDisplayName: z.string().min(1),
});
