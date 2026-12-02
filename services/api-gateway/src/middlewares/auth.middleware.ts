import { Request, Response, NextFunction } from "express";
import { StatusCode } from "@/utils/StatusEnum";
import { TokenService } from "@/services/token.service";
import { TokenRepository } from "@/repositories/token.repository";

const tokenServ = new TokenService(new TokenRepository());

export const verifyUser = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
        return res
            .status(StatusCode.Unauthorized)
            .json({ message: "Access Denied: No Token Provided" });
    }
    req.user = await tokenServ.verify(header.slice(7));
    return next();
};

export const requireRegister = (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    if (req.user?.sessionId)
        return res
            .status(StatusCode.Unauthorized)
            .json({ message: "Access Denied: Guest User Restricted" });
    return next();
};

export const optionalAuth = (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    if (!req.headers.authorization) return next();
    return verifyUser(req, res, next);
};
