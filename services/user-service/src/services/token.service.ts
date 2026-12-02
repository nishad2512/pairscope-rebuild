import {
    AccessPayload,
    IRefreshRepository,
    ITokenService,
    RefreshPayload,
} from "@/interfaces/refresh.interface";
import * as jwt from "jsonwebtoken";
import { IHashService } from "@/interfaces/hash.interface";
import AppError from "@/utils/AppError";
import { IBlacklistRepository } from "@/interfaces/blacklist.interface";
import { IUserRepo } from "@/interfaces/user.interface";
import { createHash, randomUUID } from "node:crypto";
import { inject, injectable } from "tsyringe";
import { StatusCode } from "@/utils/StatusEnum";

@injectable()
export class TokenService implements ITokenService {
    constructor(
        @inject("IRefreshRepository") private readonly repo: IRefreshRepository,
        @inject("IHashService") private readonly hasher: IHashService,
        @inject("IBlacklistRepository")
        private readonly blacklistRepo: IBlacklistRepository,
        @inject("IUserRepo") private readonly userRepo: IUserRepo,
    ) {}

    public generateGuestToken(partId: string, sessionId: string, role: string) {
        return jwt.sign(
            { userId: partId, role, sessionId },
            process.env.ACCESS_SECRET!,
            {
                expiresIn: "8h",
            },
        );
    }

    public generateAccessToken(userId: string, role: string, tokenVersion = 0) {
        return jwt.sign(
            { userId, role, tokenVersion, jti: randomUUID() },
            process.env.ACCESS_SECRET!,
            {
                expiresIn: "15m",
            },
        );
    }

    public async generateRefreshToken(
        userId: string,
        currentTokenId: string,
        tokenVersion = 0,
    ) {
        const token = jwt.sign(
            { userId, currentTokenId, tokenVersion },
            process.env.REFRESH_SECRET!,
            {
                expiresIn: "30d",
            },
        );

        const currentTokenHash = await this.hasher.hash(token);

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);

        await this.repo.create({
            userId,
            currentTokenId,
            currentTokenHash,
            expiresAt,
        });

        return token;
    }

    public async rotateRefreshToken(
        currentTokenId: string,
        newTokenId: string,
        tokenVersion = 0,
    ) {
        const tokenFamily = await this.repo.findByTokenId(currentTokenId);
        if (!tokenFamily) {
            throw new AppError(StatusCode.Unauthorized, "Invalid Credentials");
        }

        const token = jwt.sign(
            {
                userId: tokenFamily.userId,
                currentTokenId: newTokenId,
                tokenVersion,
            },
            process.env.REFRESH_SECRET!,
            {
                expiresIn: "30d",
            },
        );

        const currentTokenHash = await this.hasher.hash(token);

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);

        const data = {
            currentTokenHash,
            currentTokenId: newTokenId,
            previousTokenId: currentTokenId,
        };

        await this.repo.updateById(tokenFamily.id!, data);

        return token;
    }

    private tokenHash(token: string) {
        return createHash("sha256").update(token).digest("hex");
    }

    public async authenticateAccessToken(
        token: string,
    ): Promise<AccessPayload> {
        const payload = this.verifyAccessToken(token);
        if (!payload.userId || !payload.jti || !Number.isFinite(payload.exp)) {
            throw new AppError(StatusCode.Unauthorized, "Invalid access token");
        }
        if (await this.blacklistRepo.isBlacklisted(this.tokenHash(token))) {
            throw new AppError(
                StatusCode.Unauthorized,
                "Token has been revoked",
            );
        }
        const user = await this.userRepo.getUserById(payload.userId);
        if (!user || user.tokenVersion !== payload.tokenVersion) {
            throw new AppError(
                StatusCode.Unauthorized,
                "Token has been revoked",
            );
        }
        if (user.isBlocked) {
            throw new AppError(StatusCode.Forbidden, "Account is blocked");
        }
        return { ...payload, role: user.role ?? "user" };
    }

    public async revokeAccessToken(token: string): Promise<void> {
        const payload = this.verifyAccessToken(token);
        if (!Number.isFinite(payload.exp)) {
            throw new AppError(StatusCode.Unauthorized, "Invalid access token");
        }
        await this.blacklistRepo.blacklist(
            this.tokenHash(token),
            new Date(payload.exp! * 1000),
        );
    }

    public verifyAccessToken(token: string): AccessPayload {
        return jwt.verify(token, process.env.ACCESS_SECRET!) as AccessPayload;
    }

    public async verifyRefreshToken(token: string): Promise<RefreshPayload> {
        const payload = jwt.verify(
            token,
            process.env.REFRESH_SECRET!,
        ) as jwt.JwtPayload;

        const family = await this.repo.findByTokenId(payload.currentTokenId);
        if (family && family.expiresAt > new Date()) {
            const isMatch = await this.hasher.compare(
                token,
                family.currentTokenHash,
            );

            if (!isMatch) {
                throw new AppError(StatusCode.Unauthorized, "Invalid Token");
            }

            return payload as RefreshPayload;
        }

        const consumed = await this.repo.findByPreviousTokenId(
            payload.currentTokenId,
        );
        if (consumed) {
            await this.repo.revokeById(consumed.id!);
            throw new AppError(
                StatusCode.Forbidden,
                "Security violation detected. Please re-authenticate.",
            );
        }

        throw new AppError(StatusCode.Unauthorized, "Invalid token");
    }

    public async revokeRefreshToken(token: string): Promise<void> {
        const payload = jwt.verify(
            token,
            process.env.REFRESH_SECRET!,
        ) as RefreshPayload;
        await this.repo.revokeByTokenId(payload.currentTokenId);
    }
}
