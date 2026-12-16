import {
    ISessionController,
    ISessionService,
} from "@/interfaces/session.interface";
import { StatusCode } from "@/utils/StatusEnum";
import { Request, Response } from "express";

export class SessionController implements ISessionController {
    constructor(protected readonly serv: ISessionService) {}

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

    async update(req: Request, res: Response): Promise<void> {}

    async delete(req: Request, res: Response): Promise<void> {}

    async session(req: Request, res: Response): Promise<void> {}

    async sessionByUser(req: Request, res: Response): Promise<void> {}
}
