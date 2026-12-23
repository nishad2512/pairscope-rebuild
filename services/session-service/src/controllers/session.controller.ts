import { sessionParamsSchema } from "@/validators/session.validator";
import { errorResponse, successResponse } from "@/mappers/response.mapper";
import { inject, injectable } from "tsyringe";
import {
    ISessionController,
    ISessionService,
} from "@/interfaces/session.interface";
import { StatusCode } from "@/utils/StatusEnum";
import { Request, Response } from "express";

@injectable()
export class SessionController implements ISessionController {
    constructor(
        @inject("ISessionService") protected readonly serv: ISessionService,
    ) {}

    async create(req: Request, res: Response): Promise<void> {
        const userId = req.user!.userId;
        const key = req.headers["idempotency-key"] as string;
        if (!key) {
            res.status(StatusCode.BadRequest).json(
                errorResponse("Idempotency key is not assigned to the request"),
            );
        } else {
            const result = await this.serv.create(req.body, userId, key);

            res.status(result.statusCode).json(
                successResponse("Session created successfully", result.data),
            );
        }
    }

    async update(req: Request, res: Response): Promise<void> {
        const { sessionId } = sessionParamsSchema.parse(req.params);
        const result = await this.serv.update(
            sessionId,
            req.user!.userId,
            req.body,
        );

        res.status(StatusCode.Ok).json(
            successResponse("Session updated successfully", result),
        );
    }

    async delete(req: Request, res: Response): Promise<void> {
        const { sessionId } = sessionParamsSchema.parse(req.params);
        const result = await this.serv.delete(sessionId, req.user!.userId);

        res.status(StatusCode.Ok).json(
            successResponse("Session deleted successfully", {
                deleted: result,
            }),
        );
    }

    async session(req: Request, res: Response): Promise<void> {
        const { sessionId } = sessionParamsSchema.parse(req.params);
        const result = await this.serv.findById(sessionId, req.user!.userId);

        res.status(StatusCode.Ok).json(
            successResponse("Session fetched successfully", result),
        );
    }

    async sessionByUser(req: Request, res: Response): Promise<void> {
        const userId = req.user!.userId;
        const result = await this.serv.findByUser(userId);

        res.status(StatusCode.Ok).json(
            successResponse("Sessions fetched successfully", result),
        );
    }
}


// invitation per user - will need to create invitation link as many as the users
// common link for multiple users !!