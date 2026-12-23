import { z } from "zod";

const createInvitationSchema = z.object({
    email: z.email(),
});

export type CreateInvitationDTO = z.infer<typeof createInvitationSchema>;
