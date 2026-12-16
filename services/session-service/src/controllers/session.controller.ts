import { inject, injectable } from "tsyringe";
import {
    ISessionController,
    ISessionService,
} from "@/interfaces/session.interface";
import { StatusCode } from "@/utils/StatusEnum";
import { Request, Response } from "express";

@injectable()
export class SessionController implements ISessionController {
    constructor(@inject("ISessionService") protected readonly serv: ISessionService) {}

    async create(req: Request, res: Response): Promise<void> {
        const userId = req.user!.userId;
        const key = req.headers["idempotency-key"] as string;
        if (!key) {
            res.status(StatusCode.BadRequest).json({
                success: false,
                message: "Idempotency key is not assigned to the request",
            });
        }
        const result = await this.serv.create(req.body, userId, key);

        res.status(result.statusCode).json(result.data);
    }

    async update(req: Request, res: Response): Promise<void> {
        const sessionId = req.params.sessoinId as string;
        const result = await this.serv.update(sessionId, req.body);

        res.status(StatusCode.Ok).json(result);
    }

    async delete(req: Request, res: Response): Promise<void> {
        const sessionId = req.params.sessoinId as string;
        const result = await this.serv.delete(sessionId);

        res.status(StatusCode.Ok).json({ success: result });
    }

    async session(req: Request, res: Response): Promise<void> {
        const sessionId = req.params.sessoinId as string;
        const result = await this.serv.findById(sessionId);

        res.status(StatusCode.Ok).json(result);
    }

    async sessionByUser(req: Request, res: Response): Promise<void> {
        const userId = req.user!.userId;
        const result = await this.serv.findByUser(userId);

        res.status(StatusCode.Ok).json(result);
    }
}
