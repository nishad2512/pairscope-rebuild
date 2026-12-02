import { SecurityRepository } from "@/repositories/security.repository";
import { TokenService } from "@/services/token.service";
import { container } from "tsyringe";
import { Request, Response } from "express";
import { IUserService } from "@/interfaces/user.interface";
import { StatusCode } from "@/utils/StatusEnum";
import { inject, injectable } from "tsyringe";
import AppError from "@/utils/AppError";

const REFRESH_COOKIE_NAME = "pairscope_refresh";

@injectable()
export class AuthController {
    constructor(@inject("IUserService") private readonly serv: IUserService) {}

    private setRefreshToken(res: Response, token: string) {
        res.cookie(REFRESH_COOKIE_NAME, token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 30 * 24 * 60 * 60 * 1000,
        });
    }

    public async signup(req: Request, res: Response) {
        const response = await this.serv.signup(req.body);
        this.setRefreshToken(res, response.refreshToken);

        res.status(StatusCode.Created).json({
            user: response.user,
            accessToken: response.accessToken,
        });
    }

    public async login(req: Request, res: Response) {
        const response = await this.serv.login(req.body);
        this.setRefreshToken(res, response.refreshToken);

        res.status(StatusCode.Ok).json({
            user: response.user,
            accessToken: response.accessToken,
        });
    }

    public async refresh(req: Request, res: Response) {
        const token = req.cookies[REFRESH_COOKIE_NAME];
        if (!token) {
            throw new AppError(StatusCode.Unauthorized, "Token not provided");
        }

        const response = await this.serv.refresh(token);
        this.setRefreshToken(res, response.refreshToken);

        res.status(StatusCode.Ok).json({ accessToken: response.accessToken });
    }

    public async logout(req: Request, res: Response) {
        const token = req.cookies[REFRESH_COOKIE_NAME];
        let refreshPayload;
        if (token) {
            try {
                refreshPayload = await container.resolve(TokenService).verifyRefreshToken(token);
            } catch (error) {
                // Stale refresh cookies must not prevent revoking a valid access token.
                if (!(error instanceof AppError) && !["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes((error as Error).name)) throw error;
            }
            if (refreshPayload && refreshPayload.userId !== req.user!.userId)
                throw new AppError(StatusCode.Forbidden, "Refresh token belongs to another user");
            if (refreshPayload) await this.serv.logout(token);
        }
        await container.resolve(SecurityRepository).blacklist(
            req.headers.authorization!.slice(7), new Date(req.user!.exp! * 1000),
        );
        res.clearCookie(REFRESH_COOKIE_NAME);

        res.status(StatusCode.Ok).json({ success: true });
    }

    public async me(req: Request, res: Response) {
        const user = await this.serv.me(req.user!.userId);
        res.status(StatusCode.Ok).json({ user });
    }
}
