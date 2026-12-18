import {
    ISessionRepository,
    Session,
    SessionInsert,
    SessionUpdate,
} from "@/interfaces/session.interface";
import { BaseRepository } from "./base.repository";
import { participants, sessions } from "@/database/models";
import { db } from "@/config/db";
import type { UpdateSessionDTO } from "@/validators/session.validator";
import { and, desc, eq, getTableColumns } from "drizzle-orm";

export class SessionRepository
    extends BaseRepository<typeof sessions, SessionInsert, SessionUpdate>
    implements ISessionRepository
{
    constructor() {
        super(sessions, sessions.id);
    }

    async updateOwned(
        id: string,
        ownerId: string,
        dto: UpdateSessionDTO,
    ): Promise<Session | null> {
        const [row] = await db
            .update(sessions)
            .set(dto)
            .where(and(eq(sessions.id, id), eq(sessions.creatorId, ownerId)))
            .returning();
        return row ?? null;
    }

    async deleteOwned(id: string, ownerId: string): Promise<boolean> {
        const rows = await db
            .delete(sessions)
            .where(and(eq(sessions.id, id), eq(sessions.creatorId, ownerId)))
            .returning({ id: sessions.id });
        return rows.length > 0;
    }

    async getSessionsByOrganization(orgId: string): Promise<Session[]> {
        return db
            .select()
            .from(sessions)
            .where(eq(sessions.orgId, orgId))
            .orderBy(desc(sessions.createdAt), desc(sessions.id));
    }

    async getSessionByUser(userId: string): Promise<Session[]> {
        return db
            .select(getTableColumns(sessions))
            .from(participants)
            .innerJoin(sessions, eq(sessions.id, participants.sessionId))
            .where(eq(participants.userId, userId))
            .orderBy(desc(sessions.createdAt), desc(sessions.id));
    }
}
