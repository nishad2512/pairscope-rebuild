import { RequestHandler } from "express";
import { container } from "tsyringe";
import { ITokenService } from "@/interfaces/refresh.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

export const getUser: RequestHandler = async (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
        throw new AppError(StatusCode.Unauthorized, "Access token required");
    }
    const tokenServ = container.resolve<ITokenService>("ITokenService");
    req.user = await tokenServ.authenticateAccessToken(header.slice(7));
    next();
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
    if (req.user?.role !== "admin") {
        throw new AppError(
            StatusCode.Forbidden,
            "Administrator access required",
        );
    }
    next();
};
