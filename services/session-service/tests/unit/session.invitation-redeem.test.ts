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
