import { RequestHandler } from "express";
import { container } from "tsyringe";
import { TokenService } from "@/services/token.service";
import { UserRepository } from "@/repositories/user.repository";
import { SecurityRepository } from "@/repositories/security.repository";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

export const getUser: RequestHandler = async (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new AppError(StatusCode.Unauthorized, "Access token required");
    const token = header.slice(7);
    const payload = container.resolve(TokenService).verifyAccessToken(token);
    if (!payload.userId || !payload.jti || !Number.isFinite(payload.exp))
        throw new AppError(StatusCode.Unauthorized, "Invalid access token");
    if (await container.resolve(SecurityRepository).isBlacklisted(token))
        throw new AppError(StatusCode.Unauthorized, "Token has been revoked");
    const user = await container.resolve(UserRepository).getUserById(payload.userId);
    if (!user || user.tokenVersion !== payload.tokenVersion)
        throw new AppError(StatusCode.Unauthorized, "Token has been revoked");
    if (user.isBlocked) throw new AppError(StatusCode.Forbidden, "Account is blocked");
    req.user = { ...payload, role: user.role ?? "user" };
    next();
};
export const requireAdmin: RequestHandler = (req, _res, next) => {
    if (req.user?.role !== "admin") throw new AppError(StatusCode.Forbidden, "Administrator access required");
    next();
};
