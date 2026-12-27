import { invitations } from "@/database/models/invitation.model";
import { IBaseRepository } from "@/interfaces/base.interface";
import type { CreatedInvitationResponse } from "@/mappers/invitation.mapper";
import { ParticipantResponse } from "@/mappers/participant.mapper";
import {
    CreateInvitationDTO,
    JoinInvitationDTO,
} from "@/validators/invitation.validator";
import type { Request, Response } from "express";

export type Invitation = typeof invitations.$inferSelect;
export type InvitationInsert = typeof invitations.$inferInsert;
export type InvitationUpdate = Partial<typeof invitations.$inferInsert>;

export interface IOutboxInvitePayload {
    invitationId: string;
    sessionId: string;
    invitedBy: string;
    invitee: {
        userId?: string;
        email?: string;
    };
    role: "INTERVIEWER" | "CANDIDATE" | "COLLABORATOR" | "OBSERVER";
    expiresAt: Date;
}

export interface IInvitationRepository extends IBaseRepository<
    Invitation,
    InvitationInsert,
    InvitationUpdate
> {
    findByHash(hash: string): Promise<Invitation | null>;
    findBySession(sessionId: string): Promise<Invitation[]>;
}

export interface IInvitationService {
    create(
        dto: CreateInvitationDTO,
        userId: string,
        sessionId: string,
        key: string,
    ): Promise<{
        statusCode: number;
        data: {
            invitation: CreatedInvitationResponse;
        };
    }>;
    join(
        dto: JoinInvitationDTO,
        token: string,
        key: string,
        userId?: string,
    ): Promise<{
        statusCode: number;
        data: { invitation: string | null; participant: ParticipantResponse };
    }>;
}

export interface IInvitationController {
    create(req: Request, res: Response): Promise<void>;
    join(req: Request, res: Response): Promise<void>;
}
