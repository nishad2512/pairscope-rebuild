import { z } from "zod";

export const gatewayUserSchema = z.object({
	userId: z.uuid(),
	role: z.enum(["user", "admin"]),
	tokenVersion: z.number().int().nonnegative(),
	jti: z.uuid(),
	authEpoch: z.uuid(),
	exp: z.number().int().positive(),
});
