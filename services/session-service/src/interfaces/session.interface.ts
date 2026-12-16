import { sessions } from "@/database/models";
import { IBaseRepository } from "./base.interface";
import {
    CreateSessionDTO,
    UpdateSessionDTO,
} from "@/validators/session.validator";
import { Participant } from "./participant.interface";
import { Request, Response } from "express";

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
        key: string,
    ): Promise<{
        statusCode: number;
        data: { session: Session; participant: Participant };
    }>;
    update(id: string, dto: UpdateSessionDTO): Promise<Session>;
    findById(id: string): Promise<Session>;
    delete(id: string): Promise<boolean>;
    findByUser(userId: string): Promise<Session[]>;
}

export interface ISessionController {
    create(req: Request, res: Response): Promise<void>;
    update(req: Request, res: Response): Promise<void>;
    delete(req: Request, res: Response): Promise<void>;
    session(req: Request, res: Response): Promise<void>;
    sessionByUser(req: Request, res: Response): Promise<void>;
}
