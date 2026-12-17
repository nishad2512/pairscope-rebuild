import { randomUUID } from "node:crypto";
import { inject, injectable } from "tsyringe";
import { IHashService } from "@/interfaces/hash.interface";
import { AccessPayload, ITokenService } from "@/interfaces/refresh.interface";
import {
	toAuthUser,
	toUserProfile,
	toUserResponse,
} from "@/mappers/user.mapper";
import { IUser } from "@/models/user.model";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import { LoginDTO, SignupDTO } from "@/validators/auth.validator";
import {
	IUserLookupService,
	IUserRepo,
	IUserService,
} from "../interfaces/user.interface";

@injectable()
export class UserService implements IUserService, IUserLookupService {
	constructor(
		@inject("IUserRepo") private readonly repo: IUserRepo,
		@inject("ITokenService") private readonly tokenServ: ITokenService,
		@inject("IHashService") private readonly hasher: IHashService,
	) {}

	private async issueTokens(user: IUser) {
		if (user.isBlocked)
			throw new AppError(StatusCode.Forbidden, "Account is blocked");
		const accessToken = await this.tokenServ.generateAccessToken(user);

		const refreshToken = await this.tokenServ.generateRefreshToken(
			user.id!,
			randomUUID(),
			user.tokenVersion ?? 0,
		);

		return { accessToken, refreshToken };
	}

	public async signup(dto: SignupDTO) {
		const email = dto.email.trim().toLowerCase();
		const duplicate = await this.repo.getUserByEmail(email);

		if (duplicate) {
			throw new AppError(StatusCode.Conflict, "The user already exists");
		}

		const passwordHash = await this.hasher.hash(dto.password);

		const user = await this.repo.createUser({
			displayName: dto.name.trim(),
			password: passwordHash,
			email,
			role: "user",
			tier: "free",
			avatarUrl: null,
		});

		const publicUser = toUserResponse(user);
		const issuedTokens = await this.issueTokens(user);

		return { user: publicUser, ...issuedTokens };
	}

	public async login(dto: LoginDTO) {
		const email = dto.email.trim().toLowerCase();
		const user = await this.repo.getUserByEmail(email);
		if (!user) {
			throw new AppError(
				StatusCode.Unauthorized,
				"Incorrect email or password",
			);
		}

		const passwordCheck = await this.hasher.compare(
			dto.password,
			user.password,
		);
		if (!passwordCheck) {
			throw new AppError(
				StatusCode.Unauthorized,
				"Incorrect email or password",
			);
		}

		const adminPortal = dto.portal === "admin";
		if ((user.role === "admin") !== adminPortal) {
			throw new AppError(
				StatusCode.Forbidden,
				adminPortal
					? "This account does not have administrator access. Sign in at /login."
					: "Administrator accounts must sign in at /admin/login.",
			);
		}

		const publicUser = toUserResponse(user);

		const issuedTokens = await this.issueTokens(user);

		return { user: publicUser, ...issuedTokens };
	}

	public async refresh(token: string) {
		const payload = await this.tokenServ.verifyRefreshToken(token);

		const user = await this.repo.getUserById(payload.userId);
		if (!user || payload.tokenVersion !== user.tokenVersion) {
			throw new AppError(StatusCode.Unauthorized, "Invalid credentials");
		}

		if (user.isBlocked)
			throw new AppError(StatusCode.Forbidden, "Account is blocked");
		const accessToken = await this.tokenServ.generateAccessToken(user);
		const refreshToken = await this.tokenServ.rotateRefreshToken(
			payload.currentTokenId,
			randomUUID(),
			user.tokenVersion ?? 0,
		);

		return { accessToken, refreshToken };
	}

	public async logout(user: AccessPayload, refreshToken?: string) {
		if (refreshToken) {
			let payload: any;
			try {
				payload = await this.tokenServ.verifyRefreshToken(refreshToken);
			} catch (error) {
				if (
					!(error instanceof AppError) &&
					![
						"JsonWebTokenError",
						"TokenExpiredError",
						"NotBeforeError",
					].includes((error as Error).name)
				) {
					throw error;
				}
			}
			if (payload && payload.userId !== user.userId) {
				throw new AppError(
					StatusCode.Forbidden,
					"Refresh token belongs to another user",
				);
			}
			if (payload) await this.tokenServ.revokeRefreshToken(refreshToken);
		}
		await this.tokenServ.revokeAccessToken(user);
	}

	public async me(userId: string) {
		const user = await this.repo.getUserById(userId);

		if (!user) {
			throw new AppError(StatusCode.NotFound, "User not found");
		}

		return toUserResponse(user);
	}

	public async getUser(email: string) {
		const user = await this.repo.getUserByEmail(email);

		return user ? toAuthUser(user) : null;
	}

	public async getUserProfiles(ids: string[]) {
		const users = await this.repo.getUsersByIds([...new Set(ids)]);
		return users.map(toUserProfile);
	}
}
