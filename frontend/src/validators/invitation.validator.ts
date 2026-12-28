import { z } from "zod";

export const invitationRoles = [
    "INTERVIEWER",
    "CANDIDATE",
    "COLLABORATOR",
    "OBSERVER",
] as const;

export type InvitationRole = (typeof invitationRoles)[number];

export const invitationSchema = z.object({
    email: z
        .string()
        .trim()
        .transform((value) => value || undefined)
        .refine(
            (value) => !value || z.email().safeParse(value).success,
            "Enter a valid email address.",
        ),
    role: z.enum(invitationRoles),
});

export type InvitationInput = z.output<typeof invitationSchema>;

export const joinInvitationSchema = z.object({
    displayName: z
        .string()
        .trim()
        .min(3, "Enter at least 3 characters.")
        .max(20, "Use 20 characters or fewer."),
});

export type JoinInvitationInput = z.output<typeof joinInvitationSchema>;
