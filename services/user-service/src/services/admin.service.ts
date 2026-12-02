import { injectable } from "tsyringe";
import { UserRepository } from "@/repositories/user.repository";
import { SecurityRepository } from "@/repositories/security.repository";
import { IUser } from "@/models/user.model";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

export function adminUser(user: IUser) {
    const { password, tokenVersion, ...safe } = user;
    return safe;
}
@injectable()
export class AdminService {
    constructor(private users: UserRepository, private security: SecurityRepository) {}
    async list(limit: number, offset: number) {
        return (await this.users.listUsers(limit, offset)).map(adminUser);
    }
    async get(id: string) {
        const user = await this.users.getUserById(id);
        if (!user) throw new AppError(StatusCode.NotFound, "User not found");
        return adminUser(user);
    }
    async revoke(id: string, isBlocked?: boolean) {
        const user = await this.security.revokeUser(id, isBlocked);
        if (!user) {
            await this.get(id);
            throw new AppError(StatusCode.Forbidden, "Administrator accounts cannot be modified through this endpoint");
        }
        return adminUser(user);
    }
}
