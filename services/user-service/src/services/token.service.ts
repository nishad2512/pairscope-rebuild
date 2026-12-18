import { randomUUID } from "node:crypto";
import * as jwt from "jsonwebtoken";
import { inject, injectable } from "tsyringe";
import { tokenConfig } from "@/config/token";
import { IBlacklistRepository } from "@/interfaces/blacklist.interface";
import { IHashService } from "@/interfaces/hash.interface";
import {
	AccessPayload,
	IRefreshRepository,
	ITokenService,
	RefreshPayload,
} from "@/interfaces/refresh.interface";
import { IUser } from "@/models/user.model";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

@injectable()
export class TokenService implements ITokenService {
	constructor(
		@inject("IRefreshRepository") private readonly repo: IRefreshRepository,
		@inject("IHashService") private readonly hasher: IHashService,
		@inject("IBlacklistRepository")
		private readonly blacklistRepo: IBlacklistRepository,
	) {}

	public generateGuestToken(
		partId: string,
		sessionId: string,
		role: string,
		invitationExpiresAt: string,
	) {
		const now = Math.floor(Date.now() / 1000);
		const exp = Math.min(
			Math.floor(Date.parse(invitationExpiresAt) / 1000),
			now + tokenConfig.GUEST_TOKEN_MAX_AGE,
		);
		if (!Number.isFinite(exp) || exp <= now) {
			throw new AppError(StatusCode.Unauthorized, "Invitation has expired");
		}
		return jwt.sign(
			{
				userId: partId,
				role,
				sessionId,
				tokenType: "guest",
				jti: randomUUID(),
				exp,
			},
			process.env.ACCESS_SECRET!,
		);
	}

	public async generateAccessToken(user: IUser) {
		const authEpoch = await this.blacklistRepo.publishUser(user);
		return jwt.sign(
			{
				userId: user.id,
				role: user.role,
				tokenVersion: user.tokenVersion ?? 0,
				jti: randomUUID(),
				authEpoch,
			},
			process.env.ACCESS_SECRET!,
			{ expiresIn: tokenConfig.ACCESS_TOKEN_MAX_AGE },
		);
	}

	public async generateRefreshToken(
		userId: string,
		currentTokenId: string,
		tokenVersion = 0,
	) {
		const exp =
			Math.floor(Date.now() / 1000) + tokenConfig.REFRESH_TOKEN_MAX_AGE;
		const token = jwt.sign(
			{ userId, currentTokenId, tokenVersion, exp },
			process.env.REFRESH_SECRET!,
		);
		const currentTokenHash = await this.hasher.hash(token);
		const expiresAt = new Date(exp * 1000);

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

		const now = Math.floor(Date.now() / 1000);
		const exp = Math.min(
			Math.floor(tokenFamily.expiresAt.getTime() / 1000),
			now + tokenConfig.REFRESH_TOKEN_MAX_AGE,
		);
		if (exp <= now)
			throw new AppError(StatusCode.Unauthorized, "Invalid Credentials");

		const token = jwt.sign(
			{
				userId: tokenFamily.userId,
				currentTokenId: newTokenId,
				tokenVersion,
				exp,
			},
			process.env.REFRESH_SECRET!,
		);
		const currentTokenHash = await this.hasher.hash(token);

		const data = {
			currentTokenHash,
			currentTokenId: newTokenId,
			previousTokenId: currentTokenId,
		};

		await this.repo.updateById(tokenFamily.id!, data);

		return token;
	}

	public async revokeAccessToken(payload: AccessPayload): Promise<void> {
		await this.blacklistRepo.blacklist(
			payload.jti!,
			payload.authEpoch!,
			new Date(payload.exp! * 1000),
		);
	}

	public async verifyRefreshToken(token: string): Promise<RefreshPayload> {
		const payload = jwt.verify(
			token,
			process.env.REFRESH_SECRET!,
		) as jwt.JwtPayload;

		const family = await this.repo.findByTokenId(payload.currentTokenId);
		if (family && family.expiresAt > new Date()) {
			const isMatch = await this.hasher.compare(token, family.currentTokenHash);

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
