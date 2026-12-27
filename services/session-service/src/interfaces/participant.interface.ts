import { participants } from "@/database/models";
import { IBaseRepository } from "./base.interface";

export type Participant = typeof participants.$inferSelect;
export type ParticipantInsert = typeof participants.$inferInsert;
export type ParticipantUpdate = Partial<typeof participants.$inferInsert>;

export interface IParticipantRepository extends IBaseRepository<
    Participant,
    ParticipantInsert,
    ParticipantUpdate
> {
    hasParticipant(sessionId: string, userId: string): Promise<boolean>;
    findRole(sessionId: string, userId: string): Promise<string | null>;
    findBySession(sessionId: string): Promise<Participant[]>;
}
