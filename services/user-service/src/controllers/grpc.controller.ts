import { createHmac, timingSafeEqual } from "node:crypto";
import * as grpc from "@grpc/grpc-js";
import { inject, injectable } from "tsyringe";
import { IGuestTokenService } from "@/interfaces/refresh.interface";
import {
	AuthUser,
	IUserLookupService,
	UserProfile,
} from "@/interfaces/user.interface";
import { grpcError } from "@/middlewares/grpc-error";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import {
	guestTokenSchema,
	userLookupSchema,
	userProfilesSchema,
} from "@/validators/grpc.validator";

function requireAcceptedInvitation(
	metadata: grpc.Metadata,
	request: ReturnType<typeof guestTokenSchema.parse>,
): void {
	const [timestamp] = metadata.get("x-invite-timestamp");
	const [signature] = metadata.get("x-invite-signature");
	const secret = process.env.ACCESS_SECRET;

	if (
		!secret ||
		typeof timestamp !== "string" ||
		!/^\d+$/.test(timestamp) ||
		Math.abs(Date.now() - Number(timestamp)) > 30_000 ||
		typeof signature !== "string" ||
		!/^[a-f0-9]{64}$/.test(signature)
	) {
		throw new AppError(
			StatusCode.Unauthorized,
			"Accepted invitation proof required",
		);
	}

	const { partId, sessionId, role, invitation_expires_at } = request;
	const expected = createHmac("sha256", secret)
		.update(
			[
				"guest-invitation-accepted",
				timestamp,
				partId,
				sessionId,
				role,
				invitation_expires_at,
			].join("\n"),
		)
		.digest();

	if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) {
		throw new AppError(
			StatusCode.Unauthorized,
			"Invalid accepted invitation proof",
		);
	}
}

@injectable()
export class GrpcController {
	constructor(
		@inject("IUserLookupService")
		private readonly users: IUserLookupService,
		@inject("ITokenService") private readonly tokens: IGuestTokenService,
	) {}

	async getUserData(
		call: grpc.ServerUnaryCall<{ email: string }, AuthUser>,
		callback: grpc.sendUnaryData<AuthUser>,
	) {
		try {
			const { email } = userLookupSchema.parse(call.request);
			const user = await this.users.getUser(email);
			if (!user) throw new AppError(StatusCode.NotFound, "User not found");
			callback(null, user);
		} catch (error) {
			callback(grpcError(error));
		}
	}

	async getUserProfiles(
		call: grpc.ServerUnaryCall<{ userIds: string[] }, { users: UserProfile[] }>,
		callback: grpc.sendUnaryData<{ users: UserProfile[] }>,
	) {
		try {
			const { userIds } = userProfilesSchema.parse(call.request);
			callback(null, {
				users: await this.users.getUserProfiles(userIds),
			});
		} catch (error) {
			callback(grpcError(error));
		}
	}

	setGuestUser(
		call: grpc.ServerUnaryCall<
			{
				partId: string;
				sessionId: string;
				role: string;
				invitation_expires_at?: string;
			},
			{ token: string }
		>,
		callback: grpc.sendUnaryData<{ token: string }>,
	) {
		try {
			const request = guestTokenSchema.parse(call.request);
			requireAcceptedInvitation(call.metadata, request);
			const { partId, sessionId, role, invitation_expires_at } = request;
			callback(null, {
				token: this.tokens.generateGuestToken(
					partId,
					sessionId,
					role,
					invitation_expires_at,
				),
			});
		} catch (error) {
			callback(grpcError(error));
		}
	}
}
