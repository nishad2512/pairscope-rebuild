import "reflect-metadata";
import { beforeEach, describe, expect, it } from "vitest";
import { MockProxy, mock } from "vitest-mock-extended";
import { IHashService } from "../../src/interfaces/hash.interface";
import { ITokenService } from "../../src/interfaces/refresh.interface";
import { IUserRepo } from "../../src/interfaces/user.interface";
import { UserService } from "../../src/services/user.service";

describe("UserService - Signup", () => {
	let userService: UserService;
	let userRepoMock: MockProxy<IUserRepo>;
	let tknServMock: MockProxy<ITokenService>;
	let hashServMock: MockProxy<IHashService>;

	beforeEach(() => {
		userRepoMock = mock<IUserRepo>();
		tknServMock = mock<ITokenService>();
		hashServMock = mock<IHashService>();

		userService = new UserService(userRepoMock, tknServMock, hashServMock);
	});

	it("hashes password, creates a new user, and returns with jwt token and user", async () => {
		userRepoMock.getUserByEmail.mockResolvedValue(null);
		hashServMock.hash.mockResolvedValue("hashedpassword123");
		userRepoMock.createUser.mockResolvedValue({
			id: "1234",
			displayName: "string",
			email: "string",
			password: "hashedpassword123",
			role: "user",
			tier: "free",
			isBlocked: false,
			avatarUrl: null,
		});
		tknServMock.generateAccessToken.mockResolvedValue("string");
		tknServMock.generateRefreshToken.mockResolvedValue("string");

		const result = await userService.signup({
			name: "string",
			email: "string",
			password: "string",
			confirmPassword: "string",
		});

		expect(result).toStrictEqual({
			accessToken: "string",
			refreshToken: "string",
			user: {
				displayName: "string",
				email: "string",
				role: "user",
				tier: "free",
				avatar: null,
			},
		});
		expect(userRepoMock.getUserByEmail).toHaveBeenCalledWith("string");
		expect(hashServMock.hash).toHaveBeenCalledWith("string");
		expect(userRepoMock.createUser).toHaveBeenCalledWith({
			displayName: "string",
			email: "string",
			password: "hashedpassword123",
			role: "user",
			tier: "free",
			avatarUrl: null,
		});
	});
});
