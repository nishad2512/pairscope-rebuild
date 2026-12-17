import type { Transaction } from "@/database/types";
import type { Session } from "./session.interface";
import type { invitations } from "@/database/models/invitation.model";
import type { IBaseRepository } from "./base.interface";

export type Invitation = typeof invitations.$inferSelect;
export type InvitationInsert = typeof invitations.$inferInsert;
export type InvitationUpdate = Partial<InvitationInsert>;

export interface IInvitationRepository
	extends IBaseRepository<Invitation, InvitationInsert, InvitationUpdate> {
	revokePending(id: string): Promise<void>;
	findForRedemption(
		tokenHash: string,
		tx: Transaction,
	): Promise<{ invitation: Invitation; session: Session } | null>;
}
