import { createHash } from "node:crypto";
import { and, eq, gt, lte, sql } from "drizzle-orm";
import { injectable } from "tsyringe";
import { db } from "@/config/db";
import { tokenBlacklist } from "@/models/blacklist.model";
import { users } from "@/models/user.model";
import { refresh } from "@/models/refresh.model";

@injectable()
export class SecurityRepository {
    private hash(token: string) { return createHash("sha256").update(token).digest("hex"); }
    async isBlacklisted(token: string) {
        const [entry] = await db.select().from(tokenBlacklist).where(and(
            eq(tokenBlacklist.tokenHash, this.hash(token)), gt(tokenBlacklist.expiresAt, new Date())
        )).limit(1);
        return !!entry;
    }
    async blacklist(token: string, expiresAt: Date) {
        await db.insert(tokenBlacklist).values({ tokenHash: this.hash(token), expiresAt }).onConflictDoNothing();
        await db.delete(tokenBlacklist).where(lte(tokenBlacklist.expiresAt, new Date()));
    }
    async revokeUser(userId: string, isBlocked?: boolean) {
        return db.transaction(async tx => {
            const [user] = await tx.update(users).set({
                tokenVersion: sql`${users.tokenVersion} + 1`,
                ...(isBlocked === undefined ? {} : { isBlocked }),
            }).where(and(eq(users.id, userId), eq(users.role, "user"))).returning();
            if (user) await tx.update(refresh).set({ revokedAt: new Date() }).where(eq(refresh.userId, userId));
            return user;
        });
    }
}
