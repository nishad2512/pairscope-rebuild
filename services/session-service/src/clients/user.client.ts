import type {
	GuestRequest,
	IUserClient,
	UserRpc,
} from "@/interfaces/client.interface";
import { createHmac } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import {
	Client,
	Metadata,
	credentials,
	loadPackageDefinition,
} from "@grpc/grpc-js";
import { loadSync } from "@grpc/proto-loader";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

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
		const secret = process.env.ACCESS_SECRET;
		if (!secret)
			throw new AppError(
				StatusCode.ServiceUnavailable,
				"Guest credential could not be issued",
			);

		const timestamp = Date.now().toString();
		const signature = createHmac("sha256", secret)
			.update(
				[
					"guest-invitation-accepted",
					timestamp,
					request.partId,
					request.sessionId,
					request.role,
					request.invitation_expires_at,
				].join("\n"),
			)
			.digest("hex");
		const metadata = new Metadata();
		metadata.set("x-invite-timestamp", timestamp);
		metadata.set("x-invite-signature", signature);

		const client = this.getClient();
		return new Promise((resolve, reject) => {
			client.setGuestUser(
				request,
				metadata,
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
