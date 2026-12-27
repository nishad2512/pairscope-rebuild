import {
    IInvitationController,
    IInvitationService,
} from "@/interfaces/invitation.interface";
import { errorResponse, successResponse } from "@/mappers/response.mapper";
import { StatusCode } from "@/utils/StatusEnum";
import { sessionParamsSchema } from "@/validators/session.validator";
import { Request, Response } from "express";
import { inject, injectable } from "tsyringe";

@injectable()
export class InvitationController implements IInvitationController {
    constructor(
        @inject("IInvitationService") private readonly serv: IInvitationService,
    ) {}

    async create(req: Request, res: Response): Promise<void> {
        const { sessionId } = sessionParamsSchema.parse(req.params);
        const userId = req.user!.userId;
        const key = req.headers["idempotency-key"] as string;

        if (!key) {
            res.status(StatusCode.BadRequest).json(
                errorResponse("Idempotency key is not assigned to the request"),
            );
        } else {
            const result = await this.serv.create(
                req.body,
                userId,
                sessionId,
                key,
            );

            res.status(result.statusCode).json(
                successResponse("Invitaion created successfully", result.data),
            );
        }
    }

    async join(req: Request, res: Response): Promise<void> {
        const { token } = req.params;
        const userId = req.user!.userId ?? null;
        const key = req.headers["idempotency-key"] as string;

        if (!key) {
            res.status(StatusCode.BadRequest).json(
                errorResponse("Idempotency key is not assigned to the request"),
            );
        } else {
            const result = await this.serv.join(
                req.body,
                token as string,
                key,
				userId
            );

            res.status(result.statusCode).json(
                successResponse("Invitaion created successfully", result.data),
            );
        }
    }
}
