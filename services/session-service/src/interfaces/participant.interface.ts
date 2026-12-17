import type { Transaction } from "@/database/types";
import { participants } from "@/database/models";
import { IBaseRepository } from "./base.interface";

export type Participant = typeof participants.$inferSelect;
export type ParticipantInsert = typeof participants.$inferInsert;
export type ParticipantUpdate = Partial<typeof participants.$inferInsert>;

export interface IParticipantRepository
    extends IBaseRepository<Participant, ParticipantInsert, ParticipantUpdate> {
    findBySessionId(sessionId: string): Promise<Participant[]>;
    findRole(
        sessionId: string,
        userId: string,
    ): Promise<Participant["role"] | null>;
    hasParticipant(
        sessionId: string,
        userId: string,
        tx?: Transaction,
    ): Promise<boolean>;
}
