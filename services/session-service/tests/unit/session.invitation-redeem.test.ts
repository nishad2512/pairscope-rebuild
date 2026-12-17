import { createHmac, randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { getOptionalUser } from "@/middlewares/auth.middleware";
import type { ISessionInvitePublisher } from "@/interfaces/invitation.interface";
import type { IUserClient } from "@/interfaces/client.interface";
import type { ISessionRepository } from "@/interfaces/session.interface";
import { describe, expect, it, vi } from "vitest";
import { mock } from "vitest-mock-extended";
import type { Transaction } from "@/database/types";
import type {
	Invitation,
	IInvitationRepository,
} from "@/interfaces/invitation.interface";
import type {
	IParticipantRepository,
	Participant,
} from "@/interfaces/participant.interface";
import type { ISessionService, Session } from "@/interfaces/session.interface";
import { InvitationService } from "@/services/invitation.service";

const tx = {} as Transaction;
vi.mock("@/database/transaction-manager", () => ({
	withTransaction: (run: (transaction: Transaction) => Promise<unknown>) =>
		run(tx),
}));

function setup() {
	const repository = mock<IInvitationRepository>();
	const participants = mock<IParticipantRepository>();
	const service = new InvitationService(
		mock<ISessionService>(),
		repository,
		participants,
		mock<ISessionRepository>(),
		mock<IUserClient>(),
		mock<ISessionInvitePublisher>(),
	);
	const invitation = mock<Invitation>({
		id: "invite",
		status: "PENDING",
		expiresAt: new Date(Date.now() + 60_000),
		invitedUserId: null,
		role: "CANDIDATE",
	});
	const session = mock<Session>({
		id: "session",
		status: "LIVE",
		endedAt: null,
		expiresAt: null,
	});
	repository.findForRedemption.mockResolvedValue({ invitation, session });
	participants.create.mockResolvedValue(
		mock<Participant>({ id: "participant" }),
	);
	return { repository, participants, service, invitation, session };
}

describe("InvitationService - Redeem", () => {
	it("joins and accepts in one transaction using the saved expiration", async () => {
		const { repository, participants, service, invitation } = setup();
		const result = await service.redeem("token", "Guest");
		expect(result.expiresAt).toBe(invitation.expiresAt);
		expect(participants.create).toHaveBeenCalledWith(
			expect.objectContaining({
				role: "CANDIDATE",
				userId: null,
				invitationId: "invite",
				sessionId: "session",
			}),
			tx,
		);
		expect(repository.update).toHaveBeenCalledWith(
			"invite",
			expect.objectContaining({
				status: "ACCEPTED",
				acceptedAt: expect.any(Date),
			}),
			tx,
		);
	});

	it.each(["ACCEPTED", "REVOKED", "EXPIRED"] as const)(
		"rejects %s invitations",
		async (status) => {
			const { participants, service, invitation } = setup();
			invitation.status = status;
			await expect(service.redeem("token", "Guest")).rejects.toMatchObject({
				statusCode: 409,
			});
			expect(participants.create).not.toHaveBeenCalled();
		},
	);

	it("rejects redemption after the session ends", async () => {
		const { participants, service, session } = setup();
		session.status = "COMPLETED";
		await expect(service.redeem("token", "Guest")).rejects.toMatchObject({
			statusCode: 409,
		});
		expect(participants.create).not.toHaveBeenCalled();
	});
});

describe("Registered invitation redemption", () => {
	it("creates a membership linked to the signed-in account", async () => {
		const { service, participants, invitation } = setup();
		invitation.invitedUserId = "account";
		await service.redeem("token", "Account name", "account");
		expect(participants.hasParticipant).toHaveBeenCalledWith(
			"session",
			"account",
			tx,
		);
		expect(participants.create).toHaveBeenCalledWith(
			expect.objectContaining({
				userId: "account",
				displayName: "Account name",
			}),
			tx,
		);
	});

	it.each([undefined, "another-account"])(
		"protects account-bound invites from %s",
		async (userId) => {
			const { service, participants, invitation } = setup();
			invitation.invitedUserId = "account";
			await expect(
				service.redeem("token", "Name", userId),
			).rejects.toMatchObject({ statusCode: 403 });
			expect(participants.create).not.toHaveBeenCalled();
		},
	);

	it("leaves the invite unused when the account is already a participant", async () => {
		const { service, participants, repository } = setup();
		participants.hasParticipant.mockResolvedValue(true);
		await expect(
			service.redeem("token", "Account name", "account"),
		).rejects.toMatchObject({ statusCode: 409 });
		expect(participants.create).not.toHaveBeenCalled();
		expect(repository.update).not.toHaveBeenCalled();
	});
});

describe("Optional invitation authentication", () => {
	it("allows anonymous requests and rejects incomplete credentials", () => {
		const next = vi.fn();
		getOptionalUser({ headers: {} } as Request, mock<Response>(), next);
		expect(next).toHaveBeenCalledOnce();

		const request = mock<Request>({
			headers: { authorization: "Bearer test" },
		});
		expect(() => getOptionalUser(request, mock<Response>(), next)).toThrow();
		expect(next).toHaveBeenCalledOnce();
	});

	it("accepts signed account claims and rejects expired claims", () => {
		vi.stubEnv("ACCESS_SECRET", "invitation-auth-test");
		try {
			const timestamp = Date.now().toString();
			const originalUrl = "/sessions/invitations/redeem";
			const claims = {
				userId: randomUUID(),
				jti: randomUUID(),
				authEpoch: randomUUID(),
				role: "user",
				tokenVersion: 0,
				exp: Math.floor(Date.now() / 1000) + 60,
			};
			const requestFor = (exp: number) => {
				const payload = JSON.stringify({ ...claims, exp });
				const signature = createHmac("sha256", "invitation-auth-test")
					.update(
						["gateway-request", timestamp, "POST", originalUrl, payload].join(
							"\n",
						),
					)
					.digest("hex");
				return mock<Request>({
					originalUrl,
					method: "POST",
					headers: {
						"x-user-payload": payload,
						"x-gateway-timestamp": timestamp,
						"x-gateway-signature": signature,
					},
				});
			};
			const request = requestFor(claims.exp);
			getOptionalUser(request, mock<Response>(), vi.fn());
			expect(request.user).toEqual(claims);
			expect(() =>
				getOptionalUser(requestFor(1), mock<Response>(), vi.fn()),
			).toThrow();
		} finally {
			vi.unstubAllEnvs();
		}
	});
});
