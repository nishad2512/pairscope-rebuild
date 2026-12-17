import * as jwt from "jsonwebtoken";
import { ITokenRepository } from "@/interfaces/token.interface";
import {
    accessTokenSchema,
    accountStateSchema,
    guestAccessTokenSchema,
} from "@/validators/token.validator";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

export class TokenService {
    constructor(private readonly repo: ITokenRepository) {}

    public verifyGuest(token: string, sessionId: string) {
        const result = guestAccessTokenSchema.safeParse(
            jwt.verify(token, process.env.ACCESS_SECRET!, { algorithms: ["HS256"] }),
        );
        if (!result.success || result.data.sessionId !== sessionId) {
            throw new AppError(StatusCode.Forbidden, "Guest does not have access to this session");
        }
        return result.data;
    }

    public async verify(token: string) {
        const result = accessTokenSchema.safeParse(
            jwt.verify(token, process.env.ACCESS_SECRET!, {
                algorithms: ["HS256"],
            }),
        );
        if (!result.success)
            throw new AppError(StatusCode.Unauthorized, "Invalid access token");
        
        const payload = result.data;
        let state;
        try {
            state = await this.repo.getState(payload);
        } catch {
            throw new AppError(
                StatusCode.ServiceUnavailable,
                "Authentication storage is unavailable",
            );
        }

        const [epoch, account, revoked, pending] = state;
        if (epoch !== payload.authEpoch || !account || revoked || pending) {
            throw new AppError(
                StatusCode.Unauthorized,
                "Token has been revoked",
            );
        }

        const user = accountStateSchema.parse(JSON.parse(account));
        if (user.tokenVersion !== payload.tokenVersion)
            throw new AppError(
                StatusCode.Unauthorized,
                "Token has been revoked",
            );
        if (user.isBlocked)
            throw new AppError(StatusCode.Forbidden, "Account is blocked");

        return { ...payload, role: user.role };
    }
}
