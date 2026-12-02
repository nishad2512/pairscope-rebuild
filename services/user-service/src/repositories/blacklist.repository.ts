import { randomUUID } from "node:crypto";
import { injectable } from "tsyringe";
import { getRedis } from "@/config/redis";
import { IUser } from "@/models/user.model";
import { IBlacklistRepository } from "@/interfaces/blacklist.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

@injectable()
export class BlacklistRepository implements IBlacklistRepository {
    async blacklist(
        jti: string,
        authEpoch: string,
        expiresAt: Date,
    ): Promise<void> {
        const redis = await getRedis();
        if (expiresAt.getTime() > Date.now())
            await redis.set(`auth:revoked:${authEpoch}:${jti}`, "1", {
                EXAT: Math.ceil(expiresAt.getTime() / 1000),
            });
    }

    async beginRevocation(userId: string): Promise<void> {
        const redis = await getRedis();
        // Leave this marker on failure: requests stay denied until an admin retries.
        await redis.set(`auth:pending:${userId}`, "1");
    }

    async publishUser(
        user: IUser,
        completeRevocation = false,
    ): Promise<string> {
        const redis = await getRedis();
        await redis.set("auth:epoch", randomUUID(), { NX: true });
        const epoch = await redis.get("auth:epoch");
        if (!epoch)
            throw new AppError(
                StatusCode.ServiceUnavailable,
                "Authentication storage is unavailable",
            );
        const state = JSON.stringify({
            tokenVersion: user.tokenVersion ?? 0,
            role: user.role ?? "user",
            isBlocked: user.isBlocked ?? false,
        });
        const result = await redis.eval(
            `
            if redis.call("EXISTS", KEYS[2]) == 1 and ARGV[2] ~= "1" then return 0 end
            local old = redis.call("GET", KEYS[1])
            local incoming = cjson.decode(ARGV[1])
            if old then
                local current = cjson.decode(old)
                if current.tokenVersion > incoming.tokenVersion then return 0 end
                if current.isBlocked and not incoming.isBlocked and current.tokenVersion == incoming.tokenVersion then return 0 end
            end
            redis.call("SET", KEYS[1], ARGV[1])
            if ARGV[2] == "1" then redis.call("DEL", KEYS[2]) end
            return 1
        `,
            {
                keys: [
                    `auth:user:${epoch}:${user.id}`,
                    `auth:pending:${user.id}`,
                ],
                arguments: [state, completeRevocation ? "1" : "0"],
            },
        );
        if (result !== 1)
            throw new AppError(
                StatusCode.Unauthorized,
                "Account state changed. Please try again",
            );
        return epoch;
    }
}
