import type { Client, Metadata, ServiceError } from "@grpc/grpc-js";
import type { AccessPayload } from "./base.interface";

export interface GuestRequest {
	partId: string;
	sessionId: string;
	role: string;
	invitation_expires_at: string;
}

type Callback<T> = (error: ServiceError | null, result?: T) => void;
type Options = { deadline: number };

export interface UserRpc extends Client {
	setGuestUser(
		request: GuestRequest,
		metadata: Metadata,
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

export interface IOrganizationClient {
	assertCanRead(orgId: string, user: AccessPayload): Promise<void>;
}
