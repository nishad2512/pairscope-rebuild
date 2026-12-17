import { randomUUID } from "node:crypto";
import { inject, injectable } from "tsyringe";
import type { z } from "zod";
import {
	type ISessionInvitePublisher,
	SessionInvitePublisher,
} from "@/clients/session-invite.publisher";
import { type IUserClient, UserClient } from "@/clients/user.client";
import type { ISessionService } from "@/interfaces/session.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import type { issueInvitationSchema } from "@/validators/invitation.validator";
import {
	type IInvitationService,
	type IssuedInvitation,
	InvitationService,
} from "./invitation.service";

type InvitationEmail = z.output<typeof issueInvitationSchema>;

export interface IInvitationDeliveryService {
	send(
		sessionId: string,
		invitedBy: string,
		input: InvitationEmail,
	): Promise<Omit<IssuedInvitation, "token">>;
}

@injectable()
export class InvitationDeliveryService implements IInvitationDeliveryService {
	constructor(
		@inject(InvitationService) private readonly invitations: IInvitationService,
		@inject("ISessionService") private readonly sessions: ISessionService,
		@inject(UserClient) private readonly users: IUserClient,
		@inject(SessionInvitePublisher)
		private readonly publisher: ISessionInvitePublisher,
	) {}

	async send(sessionId: string, invitedBy: string, input: InvitationEmail) {
		await this.sessions.assertCanInvite(sessionId, invitedBy);
		const session = await this.sessions.findById(sessionId, invitedBy);
		const inviterDisplayName = await this.users.displayName(invitedBy);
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

		const { token, ...invitation } = await this.invitations.issue({
			sessionId,
			invitedBy,
			role: input.role,
			expiresAt: input.expiresAt,
			invitedEmail: input.recipientEmail,
		});
		url.hash = new URLSearchParams({ token }).toString();
		try {
			await this.publisher.send({
				eventId: randomUUID(),
				inviteId: invitation.id,
				recipientEmail: input.recipientEmail,
				inviteUrl: url.toString(),
				expiresAt: invitation.expiresAt,
				sessionTitle: session.title,
				inviterDisplayName,
			});
		} catch (error) {
			await this.invitations.revokePending(invitation.id);
			throw error;
		}
		return invitation;
	}
}
