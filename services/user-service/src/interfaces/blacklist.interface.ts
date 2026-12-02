export interface IBlacklistRepository {
    isBlacklisted(tokenHash: string): Promise<boolean>;
    blacklist(tokenHash: string, expiresAt: Date): Promise<void>;
}
