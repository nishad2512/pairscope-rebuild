import type { sessionInviteSchema } from "@/validators/invitation.validator";
import type { z } from "zod";

export type SessionInviteEvent = z.infer<typeof sessionInviteSchema>;

export type DeliveryResult = "sent" | "expired" | "failed";

export interface IInvitationEmailService {
	deliver(
		event: SessionInviteEvent,
		signal: AbortSignal,
	): Promise<DeliveryResult>;
}
