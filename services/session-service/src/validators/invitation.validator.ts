import { z } from "zod";

export const redeemInvitationSchema = z.object({
	token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
	displayName: z.string().trim().min(1).max(120),
});

export const guestGatewaySchema = z.object({
	tokenType: z.literal("guest"),
	userId: z.uuid(),
	sessionId: z.uuid(),
	jti: z.uuid(),
	exp: z.number().int().positive(),
});
