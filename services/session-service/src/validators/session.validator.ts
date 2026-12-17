import { z } from "zod";

const baseSessionSchema = z.object({
    title: z
        .string()
        .trim()
        .min(3, "Title must contain at least 3 characters")
        .max(100),
    description: z.string().trim().max(1000).nullable().optional(),
    orgId: z.uuid().nullable().optional(),
    sessionType: z.enum(["INTERVIEW", "COLLABORATION"]),
    language: z.string().trim().min(1).max(50),
    questionId: z.uuid().nullable().optional(),
    scheduledAt: z.coerce.date().nullable().optional(),
    expiresAt: z.coerce.date().nullable().optional(),
});

export const createSessionSchema = baseSessionSchema
    .strict()
    .refine(
        ({ scheduledAt }) =>
            scheduledAt == null || scheduledAt.getTime() > Date.now(),
        {
            message: "Scheduled time must be in the future",
            path: ["scheduledAt"],
        },
    )
    .refine(
        ({ expiresAt, scheduledAt }) =>
            expiresAt == null ||
            expiresAt.getTime() > (scheduledAt?.getTime() ?? Date.now()),
        {
            message: "Expiration time must be after the scheduled time",
            path: ["expiresAt"],
        },
    );

export const updateSessionSchema = baseSessionSchema
    .omit({ orgId: true })
    .partial()
    .strict()
    .refine((data) => Object.values(data).some((val) => val !== undefined), {
        message: "At least one field must be provided for update",
    })
    .refine(
        ({ scheduledAt }) =>
            scheduledAt == null || scheduledAt.getTime() > Date.now(),
        {
            message: "Scheduled time must be in the future",
            path: ["scheduledAt"],
        },
    )
    .refine(
        ({ expiresAt, scheduledAt }) =>
            expiresAt == null ||
            expiresAt.getTime() > (scheduledAt?.getTime() ?? Date.now()),
        {
            message: "Expiration time must be after the scheduled time",
            path: ["expiresAt"],
        },
    );

export type CreateSessionDTO = z.infer<typeof createSessionSchema>;
export type UpdateSessionDTO = z.infer<typeof updateSessionSchema>;

export const sessionParamsSchema = z.object({
    sessionId: z.uuid("Invalid session ID"),
});

export const organizationSessionParamsSchema = z.object({ orgId: z.uuid() });
