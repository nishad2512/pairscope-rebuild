import { container } from "tsyringe";
import { AuthController } from "@/controllers/auth.controller";
import { IAdminService } from "@/interfaces/admin.interface";
import { IBlacklistRepository } from "@/interfaces/blacklist.interface";
import { IHashService } from "@/interfaces/hash.interface";
import {
	IRefreshRepository,
	ITokenService,
} from "@/interfaces/refresh.interface";
import { BlacklistRepository } from "@/repositories/blacklist.repository";
import { RefreshRepository } from "@/repositories/refresh.repository";
import { AdminService } from "@/services/admin.service";
import { HashService } from "@/services/hash.service";
import { TokenService } from "@/services/token.service";
import { UserService } from "@/services/user.service";
import {
	IUserLookupService,
	IUserRepo,
	IUserService,
} from "../interfaces/user.interface";
import { UserRepository } from "../repositories/user.repository";

container.registerSingleton<IBlacklistRepository>(
	"IBlacklistRepository",
	BlacklistRepository,
);
container.registerSingleton<IAdminService>("IAdminService", AdminService);
container.registerSingleton<IUserRepo>("IUserRepo", UserRepository);
container.registerSingleton<IRefreshRepository>(
	"IRefreshRepository",
	RefreshRepository,
);
container.registerSingleton<IHashService>("IHashService", HashService);
container.register<IUserService>("IUserService", { useToken: "UserService" });
container.register<IUserLookupService>("IUserLookupService", {
	useToken: "UserService",
});
container.registerSingleton<ITokenService>("ITokenService", TokenService);
container.registerSingleton("UserService", UserService);
container.registerSingleton("AuthController", AuthController);
