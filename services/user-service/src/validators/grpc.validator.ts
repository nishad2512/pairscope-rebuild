import z from "zod";

export const userLookupSchema = z.object({ email: z.email() });
export const userProfilesSchema = z.object({
	userIds: z.array(z.uuid()).max(200),
});
export const guestTokenSchema = z.object({
	partId: z.uuid(),
	sessionId: z.uuid(),
	invitation_expires_at: z.iso.datetime(),
	role: z.enum(["INTERVIEWER", "CANDIDATE", "COLLABORATOR", "OBSERVER"]),
});
