import { invitations } from "@/database/models/invitation.model";
import { IBaseRepository } from "@/interfaces/base.interface";
import { InvitationResponse } from "@/mappers/invitation.mapper";
import { CreateInvitationDTO } from "@/validators/invitation.validator";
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
> {}

export interface IInvitationService {
    create(
        dto: CreateInvitationDTO,
        userId: string,
        sessionId: string,
        key: string,
    ): Promise<{
        statusCode: number;
        data: {
            invitation: InvitationResponse;
        };
    }>;
}

export interface IInvitationController {
    create(req: Request, res: Response): Promise<void>;
}
