import { participants } from "@/database/models";
import { IBaseRepository } from "./baseRepo.interface";

export type Participant = typeof participants.$inferSelect;
export type ParticipantInsert = typeof participants.$inferInsert;
export type ParticipantUpdate = Partial<typeof participants.$inferInsert>;

export interface IParticipantRepository extends IBaseRepository<
    Participant,
    ParticipantInsert,
    ParticipantUpdate
> {}
