import { db } from "@/config/db";
import { and, eq } from "drizzle-orm";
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
    async hasParticipant(sessionId: string, userId: string): Promise<boolean> {
        const [row] = await db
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

    async findRole(sessionId: string, userId: string): Promise<string | null> {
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

    async findBySession(sessionId: string): Promise<Participant[]> {
        return await db
            .select()
            .from(participants)
            .where(eq(participants.sessionId, sessionId));
    }
}
