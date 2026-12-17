import { z } from "zod";

export const invitationRoles = {
    CANDIDATE: "Candidate",
    INTERVIEWER: "Interviewer",
    COLLABORATOR: "Collaborator",
    OBSERVER: "Observer",
} as const;

export const createInvitationSchema = z.object({
    recipientEmail: z
        .string()
        .trim()
        .pipe(z.email("Enter a valid email address.")),
    role: z.enum(["CANDIDATE", "INTERVIEWER", "COLLABORATOR", "OBSERVER"]),
    validity: z.enum(["1", "24", "72"]),
});

export const invitationTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const guestNameSchema = z
    .string()
    .trim()
    .min(1, "Enter your display name.")
    .max(120, "Use 120 characters or fewer.");
