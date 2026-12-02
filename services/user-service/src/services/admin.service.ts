import { inject, injectable } from "tsyringe";
import { IUserRepo } from "@/interfaces/user.interface";
import { IAdminService } from "@/interfaces/admin.interface";
import { toAdminUserResponse } from "@/mappers/admin.mapper";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

@injectable()
export class AdminService implements IAdminService {
    constructor(@inject("IUserRepo") private readonly repo: IUserRepo) {}

    public async list(limit: number, offset: number) {
        const users = await this.repo.listUsers(limit, offset);
        return users.map(toAdminUserResponse);
    }

    public async get(id: string) {
        const user = await this.repo.getUserById(id);
        if (!user) {
            throw new AppError(StatusCode.NotFound, "User not found");
        }
        return toAdminUserResponse(user);
    }

    public async revoke(id: string, isBlocked?: boolean) {
        const user = await this.repo.revokeUserSessions(id, isBlocked);
        if (!user) {
            await this.get(id);
            throw new AppError(
                StatusCode.Forbidden,
                "Administrator accounts cannot be modified through this endpoint",
            );
        }
        return toAdminUserResponse(user);
    }
}
