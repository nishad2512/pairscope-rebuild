import { and, eq } from "drizzle-orm";
import { sessions } from "@/database/models/session.model";
import type { Transaction } from "@/database/types";
import { invitations } from "@/database/models/invitation.model";
import type {
	IInvitationRepository,
	InvitationInsert,
	InvitationUpdate,
} from "@/interfaces/invitation.interface";
import { BaseRepository } from "./base.repository";

export class InvitationRepository
	extends BaseRepository<typeof invitations, InvitationInsert, InvitationUpdate>
	implements IInvitationRepository
{
	async revokePending(id: string): Promise<void> {
		await this.getClient()
			.update(invitations)
			.set({ status: "REVOKED" })
			.where(and(eq(invitations.id, id), eq(invitations.status, "PENDING")));
	}

	async findForRedemption(tokenHash: string, tx: Transaction) {
		const [row] = await tx
			.select({ invitation: invitations, session: sessions })
			.from(invitations)
			.innerJoin(sessions, eq(sessions.id, invitations.sessionId))
			.where(eq(invitations.tokenHash, tokenHash))
			.for("update");
		return row ?? null;
	}

	constructor() {
		super(invitations, invitations.id);
	}
}
