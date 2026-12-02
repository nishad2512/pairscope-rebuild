import { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { IAdminService } from "@/interfaces/admin.interface";
import { StatusCode } from "@/utils/StatusEnum";
import {
    adminUserIdSchema,
    adminPaginationSchema,
    adminStatusSchema,
} from "@/validators/admin.validator";

@injectable()
export class AdminController {
    constructor(
        @inject("IAdminService") private readonly serv: IAdminService,
    ) {}
    public async list(req: Request, res: Response) {
        const { limit, offset } = adminPaginationSchema.parse(req.query);
        res.status(StatusCode.Ok).json({
            users: await this.serv.list(limit, offset),
            limit,
            offset,
        });
    }
    public async get(req: Request, res: Response) {
        res.status(StatusCode.Ok).json({
            user: await this.serv.get(adminUserIdSchema.parse(req.params.id)),
        });
    }
    public async status(req: Request, res: Response) {
        const { isBlocked } = adminStatusSchema.parse(req.body);
        res.status(StatusCode.Ok).json({
            user: await this.serv.revoke(
                adminUserIdSchema.parse(req.params.id),
                isBlocked,
            ),
        });
    }
    public async revoke(req: Request, res: Response) {
        await this.serv.revoke(adminUserIdSchema.parse(req.params.id));
        res.status(StatusCode.Ok).json({ success: true });
    }
}
