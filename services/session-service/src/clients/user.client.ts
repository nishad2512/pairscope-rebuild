import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {
	Client,
	credentials,
	loadPackageDefinition,
	type ServiceError,
} from "@grpc/grpc-js";
import { loadSync } from "@grpc/proto-loader";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

interface GuestRequest {
	partId: string;
	sessionId: string;
	role: string;
	invitation_expires_at: string;
}

type Callback<T> = (error: ServiceError | null, result?: T) => void;
type Options = { deadline: number };

interface UserRpc extends Client {
	setGuestUser(
		request: GuestRequest,
		options: Options,
		callback: Callback<{ token: string }>,
	): void;
	getUserProfiles(
		request: { userIds: string[] },
		options: Options,
		callback: Callback<{
			users?: { id: string; displayName: string }[];
		}>,
	): void;
}

export interface IUserClient {
	issueGuestCredential(request: GuestRequest): Promise<string>;
	displayName(userId: string): Promise<string>;
}

export class UserClient implements IUserClient {
	private client?: UserRpc;

	private getClient() {
		if (!this.client) {
			const target = process.env.USER_SERVICE_GRPC_URL;
			if (!target)
				throw new AppError(
					StatusCode.ServiceUnavailable,
					"User service is unavailable",
				);
			const local = resolve("proto/user.proto");
			const { user } = loadPackageDefinition(
				loadSync(
					existsSync(local)
						? local
						: resolve(__dirname, "../../../../proto/user.proto"),
					{ keepCase: true },
				),
			);
			const { UserService } = user as unknown as {
				UserService: new (
					...args: ConstructorParameters<typeof Client>
				) => UserRpc;
			};
			this.client = new UserService(target, credentials.createInsecure());
		}

		return this.client;
	}

	async issueGuestCredential(request: GuestRequest): Promise<string> {
		const client = this.getClient();
		return new Promise((resolve, reject) => {
			client.setGuestUser(
				request,
				{ deadline: Date.now() + 3000 },
				(error, result) => {
					if (error || !result?.token) {
						return reject(
							new AppError(
								StatusCode.ServiceUnavailable,
								"Guest credential could not be issued",
							),
						);
					}
					resolve(result.token);
				},
			);
		});
	}

	async displayName(userId: string): Promise<string> {
		const client = this.getClient();
		return new Promise((resolve, reject) => {
			client.getUserProfiles(
				{ userIds: [userId] },
				{ deadline: Date.now() + 3000 },
				(error, result) => {
					const profile = result?.users?.find((user) => user.id === userId);
					if (error || !profile?.displayName) {
						return reject(
							new AppError(
								StatusCode.ServiceUnavailable,
								"Inviter profile is unavailable",
							),
						);
					}
					resolve(profile.displayName);
				},
			);
		});
	}
}
