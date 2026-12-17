import { afterEach, describe, expect, it, vi } from "vitest";
import { mock } from "vitest-mock-extended";
import type { ISessionInvitePublisher } from "@/clients/session-invite.publisher";
import type { IUserClient } from "@/clients/user.client";
import type { ISessionService } from "@/interfaces/session.interface";
import type { SessionResponse } from "@/mappers/session.mapper";
import { InvitationDeliveryService } from "@/services/invitation-delivery.service";
import type { IInvitationService } from "@/services/invitation.service";

function setup() {
	vi.stubEnv("FRONTEND_URL", "https://app.example");
	const invitations = mock<IInvitationService>();
	const sessions = mock<ISessionService>();
	const users = mock<IUserClient>();
	const publisher = mock<ISessionInvitePublisher>();
	const service = new InvitationDeliveryService(
		invitations,
		sessions,
		users,
		publisher,
	);
	const expiresAt = new Date(Date.now() + 60_000);
	invitations.issue.mockResolvedValue({
		id: "invite",
		sessionId: "session",
		expiresAt: expiresAt.toISOString(),
		token: "secret",
	});
	sessions.findById.mockResolvedValue(
		mock<SessionResponse>({ title: "Interview" }),
	);
	users.displayName.mockResolvedValue("Interviewer");

	const send = () =>
		service.send("session", "owner", {
			recipientEmail: "guest@example.com",
			role: "CANDIDATE",
			expiresAt,
		});
	return { invitations, publisher, send, expiresAt };
}

afterEach(() => vi.unstubAllEnvs());

describe("InvitationDeliveryService", () => {
	it("publishes an email event at creation and returns invitation metadata", async () => {
		const { publisher, send, expiresAt } = setup();
		const result = await send();
		expect(result).toEqual({
			id: "invite",
			sessionId: "session",
			expiresAt: expiresAt.toISOString(),
		});
		expect(publisher.send).toHaveBeenCalledWith({
			eventId: expect.any(String),
			inviteId: "invite",
			recipientEmail: "guest@example.com",
			inviteUrl: "https://app.example/join#token=secret",
			expiresAt: expiresAt.toISOString(),
			sessionTitle: "Interview",
			inviterDisplayName: "Interviewer",
		});
	});

	it("revokes the pending invitation if publishing fails", async () => {
		const { invitations, publisher, send } = setup();
		publisher.send.mockRejectedValue(new Error("Broker unavailable"));
		await expect(send()).rejects.toThrow("Broker unavailable");
		expect(invitations.revokePending).toHaveBeenCalledWith("invite");
	});
});
