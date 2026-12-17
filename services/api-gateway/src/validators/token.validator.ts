import z from "zod";

export const accessTokenSchema = z.object({
    userId: z.uuid(),
    role: z.enum(["user", "admin"]),
    tokenVersion: z.number().int().nonnegative(),
    jti: z.uuid(),
    authEpoch: z.uuid(),
    exp: z.number().int().positive(),
});
export const accountStateSchema = z.object({
    tokenVersion: z.number().int().nonnegative(),
    role: z.enum(["user", "admin"]),
    isBlocked: z.boolean(),
});

export const guestAccessTokenSchema = z.object({
    tokenType: z.literal("guest"),
    userId: z.uuid(),
    sessionId: z.uuid(),
    role: z.enum(["INTERVIEWER", "CANDIDATE", "COLLABORATOR", "OBSERVER"]),
    jti: z.uuid(),
    exp: z.number().int().positive(),
});
