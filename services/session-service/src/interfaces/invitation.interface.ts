import type { Request, Response } from "express";
import type { ParticipantResponse } from "@/mappers/participant.mapper";
import type { SessionResponse } from "@/mappers/session.mapper";
import type { Transaction } from "@/database/types";
import type { Session } from "./session.interface";
import type { invitations } from "@/database/models/invitation.model";
import type { IBaseRepository } from "./base.interface";

export type Invitation = typeof invitations.$inferSelect;
export type InvitationInsert = typeof invitations.$inferInsert;
export type InvitationUpdate = Partial<InvitationInsert>;

export interface IInvitationRepository
	extends IBaseRepository<Invitation, InvitationInsert, InvitationUpdate> {
	revokePending(id: string): Promise<void>;
	findForRedemption(
		tokenHash: string,
		tx: Transaction,
	): Promise<{ invitation: Invitation; session: Session } | null>;
}

export interface IssueInvitation {
	sessionId: string;
	invitedBy: string;
	role: Exclude<InvitationInsert["role"], "OWNER">;
	expiresAt: Date;
	recipientEmail: string;
}

interface IssuedInvitation {
	id: string;
	sessionId: string;
	expiresAt: string;
}

export interface IInvitationService {
	issue(input: IssueInvitation): Promise<IssuedInvitation>;
	redeem(
		token: string,
		displayName: string,
		userId?: string,
	): Promise<{ participant: ParticipantResponse; expiresAt: Date }>;
	guestSession(
		sessionId: string,
		participantId: string,
	): Promise<SessionResponse>;
}

export interface IInvitationController {
	issue(req: Request, res: Response): Promise<void>;
	redeem(req: Request, res: Response): Promise<void>;
	guestSession(req: Request, res: Response): Promise<void>;
}

export interface SessionInviteEvent {
	eventId: string;
	inviteId: string;
	recipientEmail: string;
	inviteUrl: string;
	expiresAt: string;
	sessionTitle: string;
	inviterDisplayName: string;
}

export interface ISessionInvitePublisher {
	send(event: SessionInviteEvent): Promise<void>;
}
