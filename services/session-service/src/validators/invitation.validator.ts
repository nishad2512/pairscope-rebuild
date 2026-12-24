import { z } from "zod";

export const createInvitationSchema = z.object({
    email: z.email().optional(),
    role: z.enum(["INTERVIEWER", "CANDIDATE", "COLLABORATOR", "OBSERVER"])
});

export type CreateInvitationDTO = z.infer<typeof createInvitationSchema>;
