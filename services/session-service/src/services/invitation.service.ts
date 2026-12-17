import { sessionTokens } from "@/utils/injection-tokens";
import { type ISessionInvitePublisher } from "@/clients/session-invite.publisher";
import { type IUserClient } from "@/clients/user.client";
import type { ISessionRepository } from "@/interfaces/session.interface";
import {
	toSessionResponse,
	type SessionResponse,
} from "@/mappers/session.mapper";
import { withTransaction } from "@/database/transaction-manager";
import type { IParticipantRepository } from "@/interfaces/participant.interface";
import type { Session } from "@/interfaces/session.interface";
import {
	toParticipantResponse,
	type ParticipantResponse,
} from "@/mappers/participant.mapper";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { inject, injectable } from "tsyringe";
import type {
	IInvitationRepository,
	InvitationInsert,
} from "@/interfaces/invitation.interface";
import type { ISessionService } from "@/interfaces/session.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

interface IssueInvitation {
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
	): Promise<{ participant: ParticipantResponse; expiresAt: Date }>;
	guestSession(
		sessionId: string,
		participantId: string,
	): Promise<SessionResponse>;
}

@injectable()
export class InvitationService implements IInvitationService {
	constructor(
		@inject(sessionTokens.sessionService)
		private readonly sessionService: ISessionService,
		@inject(sessionTokens.invitationRepository)
		private readonly repository: IInvitationRepository,
		@inject(sessionTokens.participantRepository)
		private readonly participants: IParticipantRepository,
		@inject(sessionTokens.sessionRepository)
		private readonly sessions: ISessionRepository,
		@inject(sessionTokens.userClient) private readonly users: IUserClient,
		@inject(sessionTokens.sessionInvitePublisher)
		private readonly publisher: ISessionInvitePublisher,
	) {}

	async issue(input: IssueInvitation) {
		await this.sessionService.assertCanInvite(input.sessionId, input.invitedBy);
		if (!(input.expiresAt.getTime() > Date.now())) {
			throw new AppError(
				StatusCode.BadRequest,
				"Invitation expiry must be in the future",
			);
		}

		const session = await this.sessionService.findById(
			input.sessionId,
			input.invitedBy,
		);
		const frontendUrl = process.env.FRONTEND_URL;
		if (!frontendUrl)
			throw new AppError(
				StatusCode.ServiceUnavailable,
				"Invitation links are unavailable",
			);
		const url = new URL("/join", frontendUrl);
		if (url.protocol !== "https:" && url.protocol !== "http:") {
			throw new AppError(
				StatusCode.ServiceUnavailable,
				"Invitation links are unavailable",
			);
		}
		const inviterDisplayName = await this.users.displayName(input.invitedBy);

		const token = randomBytes(32).toString("base64url");
		const tokenHash = createHash("sha256").update(token).digest("hex");
		const invitation = await this.repository.create({
			sessionId: input.sessionId,
			invitedBy: input.invitedBy,
			role: input.role,
			expiresAt: input.expiresAt,
			invitedEmail: input.recipientEmail,
			tokenHash,
		});

		const expiresAt = invitation.expiresAt.toISOString();
		url.hash = new URLSearchParams({ token }).toString();
		try {
			await this.publisher.send({
				eventId: randomUUID(),
				inviteId: invitation.id,
				recipientEmail: input.recipientEmail,
				inviteUrl: url.toString(),
				expiresAt,
				sessionTitle: session.title,
				inviterDisplayName,
			});
		} catch (error) {
			await this.repository.revokePending(invitation.id);
			throw error;
		}

		return { id: invitation.id, sessionId: invitation.sessionId, expiresAt };
	}

	async redeem(token: string, displayName: string) {
		const tokenHash = createHash("sha256").update(token).digest("hex");

		return withTransaction(async (tx) => {
			const match = await this.repository.findForRedemption(tokenHash, tx);
			if (!match) {
				throw new AppError(StatusCode.NotFound, "Invitation not found");
			}

			const { invitation, session } = match;
			const now = new Date();
			if (invitation.status !== "PENDING" || invitation.expiresAt <= now) {
				throw new AppError(
					StatusCode.Conflict,
					"Invitation is no longer available",
				);
			}
			if (invitation.invitedUserId || invitation.role === "OWNER") {
				throw new AppError(
					StatusCode.Forbidden,
					"Invitation cannot be used for guest access",
				);
			}
			assertSessionOpen(session, now);

			const participant = await this.participants.create(
				{
					sessionId: session.id,
					invitationId: invitation.id,
					displayName,
					role: invitation.role,
					joinedAt: now,
				},
				tx,
			);
			await this.repository.update(
				invitation.id,
				{ status: "ACCEPTED", acceptedAt: now },
				tx,
			);

			return {
				participant: toParticipantResponse(participant),
				expiresAt: invitation.expiresAt,
			};
		});
	}
	async guestSession(sessionId: string, participantId: string) {
		const participant = await this.participants.findById(participantId);
		if (
			!participant?.invitationId ||
			participant.sessionId !== sessionId ||
			participant.leftAt ||
			participant.userId
		) {
			throw new AppError(
				StatusCode.Forbidden,
				"Guest does not have access to this session",
			);
		}

		const invitation = await this.repository.findById(participant.invitationId);
		if (
			!invitation ||
			invitation.sessionId !== sessionId ||
			invitation.status !== "ACCEPTED" ||
			invitation.expiresAt <= new Date()
		) {
			throw new AppError(
				StatusCode.Forbidden,
				"Guest invitation is no longer valid",
			);
		}

		const session = await this.sessions.findById(sessionId);
		if (!session) throw new AppError(StatusCode.NotFound, "Session not found");
		assertSessionOpen(session);
		return toSessionResponse(session);
	}
}

export function assertSessionOpen(
	session: Pick<Session, "status" | "endedAt" | "expiresAt">,
	now = new Date(),
) {
	if (
		(session.status !== "SCHEDULED" && session.status !== "LIVE") ||
		session.endedAt ||
		(session.expiresAt && session.expiresAt <= now)
	) {
		throw new AppError(StatusCode.Conflict, "Session has ended");
	}
}
