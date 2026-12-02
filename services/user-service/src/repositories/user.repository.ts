import { and, eq, inArray, sql } from "drizzle-orm";
import { refresh } from "@/models/refresh.model";
import { db } from "../config/db";
import { IUserRepo } from "../interfaces/user.interface";
import { IUser, users } from "../models/user.model";
import { injectable } from "tsyringe";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

@injectable()
export class UserRepository implements IUserRepo {
    async revokeUserSessions(
        id: string,
        isBlocked?: boolean,
    ): Promise<IUser | null> {
        return db.transaction(async (tx) => {
            const [user] = await tx
                .update(users)
                .set({
                    tokenVersion: sql`${users.tokenVersion} + 1`,
                    ...(isBlocked === undefined ? {} : { isBlocked }),
                })
                .where(and(eq(users.id, id), eq(users.role, "user")))
                .returning();
            if (!user) return null;
            await tx
                .update(refresh)
                .set({ revokedAt: new Date() })
                .where(eq(refresh.userId, id));
            return user;
        });
    }

    async listUsers(limit: number, offset: number) {
        const rows = await db
            .select()
            .from(users)
            .orderBy(users.createdAt, users.id)
            .limit(limit)
            .offset(offset);
        return rows;
    }

    async createUser(user: IUser): Promise<IUser> {
        const [newUser] = await db.insert(users).values(user).returning();
        if (!newUser) {
            throw new AppError(
                StatusCode.InternalServerError,
                "Database crashed",
            );
        }
        return newUser;
    }

    async getUserById(id: string): Promise<IUser | null> {
        const [user] = await db
            .select()
            .from(users)
            .where(eq(users.id, id))
            .limit(1);

        return user || null;
    }

    async getUserByEmail(email: string): Promise<IUser | null> {
        const [user] = await db
            .select()
            .from(users)
            .where(eq(users.email, email))
            .limit(1);

        return user || null;
    }

    async getUsersByIds(
        ids: string[],
    ): Promise<Pick<IUser, "id" | "displayName" | "avatarUrl">[]> {
        if (!ids.length) return [];
        return db
            .select({
                id: users.id,
                displayName: users.displayName,
                avatarUrl: users.avatarUrl,
            })
            .from(users)
            .where(inArray(users.id, ids));
    }

    async updateUser(
        id: string,
        user: Partial<Omit<IUser, "id">>,
    ): Promise<void> {
        await db.update(users).set(user).where(eq(users.id, id));
    }

    async deleteUser(id: string): Promise<void> {
        await db.delete(users).where(eq(users.id, id));
    }
}
