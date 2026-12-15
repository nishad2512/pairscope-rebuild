import { sessions } from "@/database/models";
import { IBaseRepository } from "./baseRepo.interface";
import {
    CreateSessionDTO,
    UpdateSessionDTO,
} from "@/validators/session.validator";
import { Participant } from "./participant.interface";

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

export interface ISessionService {
    create(
        dto: CreateSessionDTO,
        userId: string,
    ): Promise<{ session: Session; participant: Participant }>;
    update(dto: UpdateSessionDTO): Promise<Session>;
    findById(id: string): Promise<Session>;
    delete(id: string): Promise<boolean>;
    findByUser(userId: string): Promise<Session>;
}
