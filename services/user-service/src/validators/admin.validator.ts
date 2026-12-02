import z from "zod";

export const adminUserIdSchema = z.uuid();
export const adminPaginationSchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).max(100000).default(0),
});
export const adminStatusSchema = z.object({ isBlocked: z.boolean() }).strict();
