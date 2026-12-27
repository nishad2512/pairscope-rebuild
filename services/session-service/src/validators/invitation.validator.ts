import { z } from "zod";

export const createInvitationSchema = z.object({
    email: z.email().optional(),
    role: z.enum(["INTERVIEWER", "CANDIDATE", "COLLABORATOR", "OBSERVER"]),
});

export const joinInvitationSchema = z.object({
    displayName: z.string().min(3).max(20),
});

export type CreateInvitationDTO = z.infer<typeof createInvitationSchema>;
export type JoinInvitationDTO = z.infer<typeof joinInvitationSchema>;
