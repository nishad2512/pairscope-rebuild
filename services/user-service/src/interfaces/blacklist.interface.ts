import { IUser } from "@/models/user.model";

export interface IBlacklistRepository {
    blacklist(jti: string, authEpoch: string, expiresAt: Date): Promise<void>;
    publishUser(user: IUser, completeRevocation?: boolean): Promise<string>;
    beginRevocation(userId: string): Promise<void>;
}
