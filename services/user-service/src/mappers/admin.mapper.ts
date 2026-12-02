import { IUser } from "@/models/user.model";
import { AdminUser } from "@/interfaces/admin.interface";

export function toAdminUserResponse(user: IUser): AdminUser {
    return {
        id: user.id,
        displayName: user.displayName,
        email: user.email,
        avatarUrl: user.avatarUrl,
        role: user.role,
        tier: user.tier,
        isBlocked: user.isBlocked,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
}
