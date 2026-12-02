import { IUser } from "@/models/user.model";

export type AdminUser = Pick<
    IUser,
    | "id"
    | "displayName"
    | "email"
    | "avatarUrl"
    | "role"
    | "tier"
    | "isBlocked"
    | "createdAt"
    | "updatedAt"
>;

export interface IAdminService {
    list(limit: number, offset: number): Promise<AdminUser[]>;
    get(id: string): Promise<AdminUser>;
    revoke(id: string, isBlocked?: boolean): Promise<AdminUser>;
}
