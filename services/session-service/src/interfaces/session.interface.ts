import type { ParticipantResponse } from "@/mappers/participant.mapper";
import type { SessionResponse } from "@/mappers/session.mapper";
import { sessions } from "@/database/models";
import { IBaseRepository } from "./base.interface";
import {
    CreateSessionDTO,
    UpdateSessionDTO,
} from "@/validators/session.validator";
import { Request, Response } from "express";
import { InvitationResponse } from "@/mappers/invitation.mapper";

export type Session = typeof sessions.$inferSelect;
export type SessionInsert = typeof sessions.$inferInsert;
export type SessionUpdate = Partial<typeof sessions.$inferInsert>;

export interface ISessionRepository extends IBaseRepository<
    Session,
    SessionInsert,
    SessionUpdate
> {
    updateOwned(
        id: string,
        ownerId: string,
        dto: UpdateSessionDTO,
    ): Promise<Session | null>;
    deleteOwned(id: string, ownerId: string): Promise<boolean>;
    getSessionByUser(userId: string): Promise<Session[]>;
}

export interface ISessionService {
    create(
        dto: CreateSessionDTO,
        userId: string,
        key: string,
    ): Promise<{
        statusCode: number;
        data: { session: SessionResponse; participant: ParticipantResponse };
    }>;
    update(
        id: string,
        userId: string,
        dto: UpdateSessionDTO,
    ): Promise<SessionResponse>;
    findById(
        id: string,
        userId: string,
    ): Promise<{
        session: SessionResponse;
        participants: ParticipantResponse[];
        invitations: InvitationResponse[];
    }>;
    delete(id: string, userId: string): Promise<boolean>;
    findByUser(userId: string): Promise<SessionResponse[]>;
    requireInterviewer(sessionId: string, userId: string): Promise<void>;
    hashRequestPayload(payload: unknown): string;
}

export interface ISessionController {
    create(req: Request, res: Response): Promise<void>;
    update(req: Request, res: Response): Promise<void>;
    delete(req: Request, res: Response): Promise<void>;
    session(req: Request, res: Response): Promise<void>;
    sessionByUser(req: Request, res: Response): Promise<void>;
}
