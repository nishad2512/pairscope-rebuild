import type { Transaction } from "@/database/types";
import { db } from "@/config/db";
import { and, asc, eq } from "drizzle-orm";
import { participants } from "@/database/models";
import { BaseRepository } from "./base.repository";
import {
    IParticipantRepository,
    Participant,
    ParticipantInsert,
    ParticipantUpdate,
} from "@/interfaces/participant.interface";

export class ParticipantRepository
    extends BaseRepository<
        typeof participants,
        ParticipantInsert,
        ParticipantUpdate
    >
    implements IParticipantRepository
{
    constructor() {
        super(participants, participants.id);
    }
    async findBySessionId(sessionId: string): Promise<Participant[]> {
        return db
            .select()
            .from(participants)
            .where(eq(participants.sessionId, sessionId))
            .orderBy(asc(participants.createdAt), asc(participants.id));
    }

    async findRole(sessionId: string, userId: string) {
        const [row] = await db
            .select({ role: participants.role })
            .from(participants)
            .where(
                and(
                    eq(participants.sessionId, sessionId),
                    eq(participants.userId, userId),
                ),
            )
            .limit(1);
        return row?.role ?? null;
    }

    async hasParticipant(
        sessionId: string,
        userId: string,
        tx?: Transaction,
    ): Promise<boolean> {
        const [row] = await this.getClient(tx)
            .select({ id: participants.id })
            .from(participants)
            .where(
                and(
                    eq(participants.sessionId, sessionId),
                    eq(participants.userId, userId),
                ),
            )
            .limit(1);
        return row !== undefined;
    }
}
