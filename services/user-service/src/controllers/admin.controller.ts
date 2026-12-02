import { Request, Response } from "express";
import { injectable } from "tsyringe";
import z from "zod";
import { AdminService } from "@/services/admin.service";
const idSchema = z.uuid();
const pagination = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).max(100000).default(0),
});
@injectable()
export class AdminController {
    constructor(private service: AdminService) {}
    async list(req: Request, res: Response) {
        const { limit, offset } = pagination.parse(req.query);
        res.json({ users: await this.service.list(limit, offset), limit, offset });
    }
    async get(req: Request, res: Response) {
        res.json({ user: await this.service.get(idSchema.parse(req.params.id)) });
    }
    async status(req: Request, res: Response) {
        const { isBlocked } = z.object({ isBlocked: z.boolean() }).strict().parse(req.body);
        res.json({ user: await this.service.revoke(idSchema.parse(req.params.id), isBlocked) });
    }
    async revoke(req: Request, res: Response) {
        await this.service.revoke(idSchema.parse(req.params.id));
        res.json({ success: true });
    }
}
