import { inject, injectable } from "tsyringe";
import { IUserRepo } from "@/interfaces/user.interface";
import { IBlacklistRepository } from "@/interfaces/blacklist.interface";
import { IHashService } from "@/interfaces/hash.interface";
import { SignupDTO } from "@/validators/auth.validator";
import { IAdminService } from "@/interfaces/admin.interface";
import { toAdminUserResponse } from "@/mappers/admin.mapper";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

@injectable()
export class AdminService implements IAdminService {
    constructor(
        @inject("IUserRepo") private readonly repo: IUserRepo,
        @inject("IHashService") private readonly hasher: IHashService,
        @inject("IBlacklistRepository")
        private readonly blacklistRepo: IBlacklistRepository,
    ) {}

    public async create(dto: SignupDTO) {
        const email = dto.email.trim().toLowerCase();
        if (await this.repo.getUserByEmail(email)) {
            throw new AppError(StatusCode.Conflict, "The user already exists");
        }
        const password = await this.hasher.hash(dto.password);
        const user = await this.repo.createUser({
            displayName: dto.name.trim(),
            email,
            password,
            role: "admin",
            tier: "free",
            avatarUrl: null,
        });
        return toAdminUserResponse(user);
    }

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
        const target = await this.repo.getUserById(id);
        if (!target) throw new AppError(StatusCode.NotFound, "User not found");
        if (target.role !== "user")
            throw new AppError(
                StatusCode.Forbidden,
                "Administrator accounts cannot be modified through this endpoint",
            );
        await this.blacklistRepo.beginRevocation(id);
        const user = await this.repo.revokeUserSessions(id, isBlocked);
        if (!user) {
            await this.get(id);
            throw new AppError(
                StatusCode.Forbidden,
                "Administrator accounts cannot be modified through this endpoint",
            );
        }
        await this.blacklistRepo.publishUser(user, true);
        return toAdminUserResponse(user);
    }
}
