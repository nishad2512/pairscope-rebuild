import { getSignedGatewayPayload } from "@/middlewares/auth.middleware";
import { guestGatewaySchema } from "@/validators/invitation.validator";
import AppError from "@/utils/AppError";
import { z } from "zod";
import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { UserClient } from "@/clients/user.client";
import { successResponse } from "@/mappers/response.mapper";
import { InvitationDeliveryService } from "@/services/invitation-delivery.service";
import { InvitationService } from "@/services/invitation.service";
import { StatusCode } from "@/utils/StatusEnum";

@injectable()
export class InvitationController {
	constructor(
		@inject(InvitationService) private readonly service: InvitationService,
		@inject(InvitationDeliveryService)
		private readonly delivery: InvitationDeliveryService,
		@inject(UserClient) private readonly users: UserClient,
	) {}

	async issue(req: Request, res: Response): Promise<void> {
		const sessionId = z.uuid().parse(req.params.sessionId);
		const invitation = await this.delivery.send(
			sessionId,
			req.user!.userId,
			req.body,
		);
		res
			.status(StatusCode.Created)
			.json(successResponse("Invitation sent", invitation));
	}

	async redeem(req: Request, res: Response): Promise<void> {
		const { token, displayName } = req.body;
		const { participant, expiresAt } = await this.service.redeem(
			token,
			displayName,
		);
		const accessToken = await this.users.issueGuestCredential({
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
