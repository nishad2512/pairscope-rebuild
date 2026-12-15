import { sessions } from "@/database/models";
import { IBaseRepository } from "./baseRepo.interface";

export type Session = typeof sessions.$inferSelect;
export type SessionInsert = typeof sessions.$inferInsert;
export type SessionUpdate = Partial<typeof sessions.$inferInsert>;

export interface ISessionRepository extends IBaseRepository<
    Session,
    SessionInsert,
    SessionUpdate
> {
    getSessionByUser(userId: string): Promise<Session[]>;
}
