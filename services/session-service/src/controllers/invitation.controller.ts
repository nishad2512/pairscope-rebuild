import type {
	IInvitationController,
	IInvitationService,
} from "@/interfaces/invitation.interface";
import type { IUserClient } from "@/interfaces/client.interface";
import { sessionTokens } from "@/utils/injection-tokens";
import { getSignedGatewayPayload } from "@/middlewares/auth.middleware";
import { guestGatewaySchema } from "@/validators/invitation.validator";
import AppError from "@/utils/AppError";
import { z } from "zod";
import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { successResponse } from "@/mappers/response.mapper";
import { StatusCode } from "@/utils/StatusEnum";

@injectable()
export class InvitationController implements IInvitationController {
	constructor(
		@inject(sessionTokens.invitationService)
		private readonly service: IInvitationService,
		@inject(sessionTokens.userClient) private readonly users: IUserClient,
	) {}

	async issue(req: Request, res: Response): Promise<void> {
		const sessionId = z.uuid().parse(req.params.sessionId);
		const invitation = await this.service.issue({
			...req.body,
			sessionId,
			invitedBy: req.user!.userId,
		});
		res
			.status(StatusCode.Created)
			.json(successResponse("Invitation sent", invitation));
	}

	async redeem(req: Request, res: Response): Promise<void> {
		const { token, displayName } = req.body;
		const userId = req.user?.userId;
		const name = userId ? await this.users.displayName(userId) : displayName;
		if (!name) {
			throw new AppError(
				StatusCode.BadRequest,
				"Display name is required for guests",
			);
		}
		const { participant, expiresAt } = await this.service.redeem(
			token,
			name,
			userId,
		);
		const accessToken = userId
			? null
			: await this.users.issueGuestCredential({
					partId: participant.id,
					sessionId: participant.sessionId,
					role: participant.role,
					invitation_expires_at: expiresAt.toISOString(),
				});
		res
			.set("Cache-Control", "no-store")
			.status(StatusCode.Ok)
			.json(
				successResponse("Invitation accepted", { participant, accessToken }),
			);
	}

	async guestSession(req: Request, res: Response): Promise<void> {
		const { sessionId } = z.object({ sessionId: z.uuid() }).parse(req.params);
		const guest = guestGatewaySchema.safeParse(getSignedGatewayPayload(req));
		if (
			!guest.success ||
			guest.data.sessionId !== sessionId ||
			guest.data.exp * 1000 <= Date.now()
		) {
			throw new AppError(
				StatusCode.Forbidden,
				"Guest does not have access to this session",
			);
		}
		const session = await this.service.guestSession(
			sessionId,
			guest.data.userId,
		);
		res
			.set("Cache-Control", "no-store")
			.status(StatusCode.Ok)
			.json(successResponse("Session fetched successfully", session));
	}
}
