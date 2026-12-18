import { decode } from "jsonwebtoken";
import { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import { IUserService } from "@/interfaces/user.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

const REFRESH_COOKIE_NAME = "pairscope_refresh";

@injectable()
export class AuthController {
	constructor(@inject("IUserService") private readonly serv: IUserService) {}

	private setRefreshToken(res: Response, token: string) {
		const payload = decode(token);
		if (
			!payload ||
			typeof payload === "string" ||
			typeof payload.exp !== "number"
		) {
			throw new AppError(
				StatusCode.InternalServerError,
				"Invalid refresh token",
			);
		}
		res.cookie(REFRESH_COOKIE_NAME, token, {
			httpOnly: true,
			secure: process.env.NODE_ENV === "production",
			sameSite: "strict",
			maxAge: Math.max(0, payload.exp * 1000 - Date.now()),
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
		await this.serv.logout(req.user!, req.cookies[REFRESH_COOKIE_NAME]);
		res.clearCookie(REFRESH_COOKIE_NAME);

		res.status(StatusCode.Ok).json({ success: true });
	}

	public async me(req: Request, res: Response) {
		const user = await this.serv.me(req.user!.userId);
		res.status(StatusCode.Ok).json({ user });
	}
}
