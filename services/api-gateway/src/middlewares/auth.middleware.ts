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
    if (req.headers.authorization === undefined) return next();
    return verifyUser(req, res, next);
};


export const authorizeSessionRequest = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    if (req.method === "POST" && /^\/invitations\/redeem\/?$/.test(req.path)) {
        return optionalAuth(req, res, next);
    }

    const guestSession = /^\/([^/]+)\/guest\/?$/.exec(req.path);
    if (req.method === "GET" && guestSession?.[1]) {
        const header = req.headers.authorization;
        if (!header?.startsWith("Bearer ")) {
            return res.status(StatusCode.Unauthorized).json({ message: "Guest token is required" });
        }
        req.user = tokenServ.verifyGuest(header.slice(7), guestSession[1]);
        return next();
    }

    return verifyUser(req, res, (error) => {
        if (error) return next(error);
        return requireRegister(req, res, next);
    });
};
