import {
    ISessionRepository,
    Session,
    SessionInsert,
    SessionUpdate,
} from "@/interfaces/session.interface";
import { BaseRepository } from "./base.repository";
import { sessions } from "@/database/models";
import { db } from "@/config/db";
import { eq } from "drizzle-orm";

export class SessionRepository
    extends BaseRepository<typeof sessions, SessionInsert, SessionUpdate>
    implements ISessionRepository
{
    constructor() {
        super(sessions, sessions.id);
    }

    async getSessionByUser(userId: string): Promise<Session[]> {
        return await db
            .select()
            .from(sessions)
            .where(eq(sessions.creatorId, userId));
    }
}
