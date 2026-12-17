import type { ISessionInvitePublisher } from "@/interfaces/invitation.interface";
import type { IUserClient } from "@/interfaces/client.interface";
import type { SessionDetailsResponse } from "@/mappers/session.mapper";
import type { ISessionRepository } from "@/interfaces/session.interface";
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mock } from "vitest-mock-extended";
import type {
	IInvitationRepository,
	Invitation,
} from "../../src/interfaces/invitation.interface";
import type { ISessionService } from "../../src/interfaces/session.interface";
import type { IParticipantRepository } from "../../src/interfaces/participant.interface";
import { InvitationService } from "../../src/services/invitation.service";
import AppError from "../../src/utils/AppError";
import { StatusCode } from "../../src/utils/StatusEnum";

describe("InvitationService - Issue", () => {
	let context: ReturnType<typeof setup>;

	function setup() {
		const sessions = mock<ISessionService>();
		const repository = mock<IInvitationRepository>();
		const users = mock<IUserClient>();
		const publisher = mock<ISessionInvitePublisher>();
		const service = new InvitationService(
			sessions,
			repository,
			mock<IParticipantRepository>(),
			mock<ISessionRepository>(),
			users,
			publisher,
		);
		const input = {
			sessionId: "session-id",
			invitedBy: "interviewer-id",
			role: "CANDIDATE" as const,
			recipientEmail: "guest@example.com",
			expiresAt: new Date(Date.now() + 60_000),
		};
		users.displayName.mockResolvedValue("Interviewer");
		sessions.findById.mockResolvedValue(
			mock<SessionDetailsResponse>({ title: "Interview" }),
		);
		repository.create.mockResolvedValue(
			mock<Invitation>({
				id: "invite-id",
				sessionId: input.sessionId,
				expiresAt: input.expiresAt,
			}),
		);
		return { sessions, repository, service, input, publisher };
	}

	beforeEach(() => {
		vi.stubEnv("FRONTEND_URL", "https://app.example");
		context = setup();
	});

	afterEach(() => vi.unstubAllEnvs());

	it("issues an opaque token and stores only its hash", async () => {
		const { sessions, repository, service, input, publisher } = context;

		const result = await service.issue(input);

		expect(sessions.assertCanInvite).toHaveBeenCalledWith(
			input.sessionId,
			input.invitedBy,
		);
		expect(result).toMatchObject({
			id: "invite-id",
			sessionId: input.sessionId,
			expiresAt: input.expiresAt.toISOString(),
		});
		const [[event]] = publisher.send.mock.calls;
		const token = new URLSearchParams(
			new URL(event.inviteUrl).hash.slice(1),
		).get("token")!;
		expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
		expect(event).toEqual({
			eventId: expect.any(String),
			inviteId: "invite-id",
			recipientEmail: input.recipientEmail,
			inviteUrl: `https://app.example/join#token=${token}`,
			expiresAt: input.expiresAt.toISOString(),
			sessionTitle: "Interview",
			inviterDisplayName: "Interviewer",
		});
		expect(result).not.toHaveProperty("token");
		const { recipientEmail, ...fields } = input;
		expect(repository.create).toHaveBeenCalledWith({
			...fields,
			invitedEmail: recipientEmail,
			tokenHash: createHash("sha256").update(token).digest("hex"),
		});
	});

	it("revokes a pending invitation if publishing fails", async () => {
		const { repository, service, input, publisher } = context;
		publisher.send.mockRejectedValue(new Error("Broker unavailable"));
		await expect(service.issue(input)).rejects.toThrow("Broker unavailable");
		expect(repository.revokePending).toHaveBeenCalledWith("invite-id");
	});

	it("does not store an invitation for an unauthorized caller", async () => {
		const { sessions, repository, service, input } = context;
		sessions.assertCanInvite.mockRejectedValue(
			new AppError(StatusCode.Forbidden, "Forbidden"),
		);

		await expect(service.issue(input)).rejects.toMatchObject({
			statusCode: StatusCode.Forbidden,
		});
		expect(repository.create).not.toHaveBeenCalled();
	});

	it("does not store an invitation with a past expiry", async () => {
		const { repository, service, input } = context;

		await expect(
			service.issue({ ...input, expiresAt: new Date(0) }),
		).rejects.toMatchObject({ statusCode: StatusCode.BadRequest });
		expect(repository.create).not.toHaveBeenCalled();
	});
});
