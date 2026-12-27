import { invitations } from "@/database/models/invitation.model";
import { BaseRepository } from "./base.repository";
import {
    IInvitationRepository,
    Invitation,
    InvitationInsert,
    InvitationUpdate,
} from "@/interfaces/invitation.interface";
import { db } from "@/config/db";
import { eq } from "drizzle-orm";

export class InvitationRepository
    extends BaseRepository<
        typeof invitations,
        InvitationInsert,
        InvitationUpdate
    >
    implements IInvitationRepository
{
    constructor() {
        super(invitations, invitations.id);
    }

    async findByHash(hash: string): Promise<Invitation | null> {
        const [row] = await db
            .select()
            .from(invitations)
            .where(eq(invitations.tokenHash, hash))
            .limit(1);

        return row ?? null;
    }

    async findBySession(sessionId: string): Promise<Invitation[]> {
        return await db
            .select()
            .from(invitations)
            .where(eq(invitations.sessionId, sessionId));
    }
}
