import { z } from "zod";

const dateField = z
    .string()
    .refine(
        (value) => !value || Number.isFinite(Date.parse(value)),
        "Enter a valid time.",
    )
    .transform((value) => (value ? new Date(value).toISOString() : null));

export const sessionSchema = z.object({
    title: z.string().trim().min(3, "Enter at least 3 characters.").max(100),
    description: z
        .string()
        .trim()
        .max(1000)
        .transform((value) => value || null),
    sessionType: z.enum(["COLLABORATION", "INTERVIEW"]),
    language: z.string().trim().min(1, "Enter a language.").max(50),
    scheduledAt: dateField,
    expiresAt: dateField,
});
export type SessionInput = z.output<typeof sessionSchema>;

export function validateSession(
    input: unknown,
    changed: (field: keyof SessionInput) => boolean,
) {
    return sessionSchema
        .superRefine((value, ctx) => {
            const scheduled = value.scheduledAt
                ? Date.parse(value.scheduledAt)
                : null;
            if (
                changed("scheduledAt") &&
                scheduled !== null &&
                scheduled <= Date.now()
            ) {
                ctx.addIssue({
                    code: "custom",
                    path: ["scheduledAt"],
                    message: "Choose a future start time.",
                });
            }
            if (
                (changed("expiresAt") || changed("scheduledAt")) &&
                value.expiresAt &&
                Date.parse(value.expiresAt) <=
                    Math.max(scheduled ?? 0, Date.now())
            ) {
                ctx.addIssue({
                    code: "custom",
                    path: ["expiresAt"],
                    message: "Expiration must be after the start time.",
                });
            }
        })
        .safeParse(input);
}
