import { and, eq, gt, lte } from "drizzle-orm";
import { injectable } from "tsyringe";
import { db } from "@/config/db";
import { tokenBlacklist } from "@/models/blacklist.model";
import { IBlacklistRepository } from "@/interfaces/blacklist.interface";

@injectable()
export class BlacklistRepository implements IBlacklistRepository {
    async isBlacklisted(tokenHash: string): Promise<boolean> {
        const [entry] = await db
            .select()
            .from(tokenBlacklist)
            .where(
                and(
                    eq(tokenBlacklist.tokenHash, tokenHash),
                    gt(tokenBlacklist.expiresAt, new Date()),
                ),
            )
            .limit(1);
        return !!entry;
    }

    async blacklist(tokenHash: string, expiresAt: Date): Promise<void> {
        await db
            .insert(tokenBlacklist)
            .values({ tokenHash, expiresAt })
            .onConflictDoNothing();
        await db
            .delete(tokenBlacklist)
            .where(lte(tokenBlacklist.expiresAt, new Date()));
    }
}
