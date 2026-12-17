import { z } from "zod";

export const redeemInvitationSchema = z.object({
	token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
	displayName: z.string().trim().min(1).max(120).optional(),
});

export const guestGatewaySchema = z.object({
	tokenType: z.literal("guest"),
	userId: z.uuid(),
	sessionId: z.uuid(),
	jti: z.uuid(),
	exp: z.number().int().positive(),
});

export const issueInvitationSchema = z.object({
	recipientEmail: z.email(),
	role: z.enum(["INTERVIEWER", "CANDIDATE", "COLLABORATOR", "OBSERVER"]),
	expiresAt: z.iso.datetime().transform((value) => new Date(value)),
});
