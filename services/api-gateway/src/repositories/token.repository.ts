import { getRedis } from "@/config/redis";
import { AccessPayload, ITokenRepository } from "@/interfaces/token.interface";

export class TokenRepository implements ITokenRepository {
    async getState(payload: AccessPayload) {
        const redis = await getRedis();
        return redis.mGet([
            "auth:epoch",
            `auth:user:${payload.authEpoch}:${payload.userId}`,
            `auth:revoked:${payload.authEpoch}:${payload.jti}`,
            `auth:pending:${payload.userId}`,
        ]);
    }
}
