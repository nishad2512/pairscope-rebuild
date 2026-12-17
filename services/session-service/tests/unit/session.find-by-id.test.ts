import { beforeEach, describe, expect, it } from "vitest";
import { StatusCode } from "../../src/utils/StatusEnum";
import {
	createdAt,
	ownerId,
	outsiderId,
	participantId,
	ownerParticipant,
	sessionId,
	sessionRow,
	setupSessionService,
} from "./session.fixtures";

describe("SessionService - find-by-id", () => {
	let context: ReturnType<typeof setupSessionService>;

	beforeEach(() => {
		context = setupSessionService();
	});

	it("returns mapped details for the owner without a membership lookup", async () => {
		const { service, sessionRepo, participantRepo } = context;
		sessionRepo.findById.mockResolvedValue(sessionRow);
		participantRepo.findBySessionId.mockResolvedValue([ownerParticipant]);

		const result = await service.findById(sessionId, ownerId);

		expect(result).toMatchObject({
			id: sessionId,
			createdAt: createdAt.toISOString(),
			scheduledAt: null,
			participants: [
				{ id: ownerParticipant.id, createdAt: createdAt.toISOString() },
			],
		});
		expect(participantRepo.hasParticipant).not.toHaveBeenCalled();
	});

	it("returns details for a recorded participant", async () => {
		const { service, sessionRepo, participantRepo } = context;
		sessionRepo.findById.mockResolvedValue(sessionRow);
		participantRepo.hasParticipant.mockResolvedValue(true);
		participantRepo.findBySessionId.mockResolvedValue([]);

		await expect(
			service.findById(sessionId, participantId),
		).resolves.toMatchObject({ id: sessionId, participants: [] });
		expect(participantRepo.hasParticipant).toHaveBeenCalledWith(
			sessionId,
			participantId,
		);
	});

	it("rejects a user with no membership", async () => {
		const { service, sessionRepo, participantRepo } = context;
		sessionRepo.findById.mockResolvedValue(sessionRow);
		participantRepo.hasParticipant.mockResolvedValue(false);

		await expect(service.findById(sessionId, outsiderId)).rejects.toMatchObject(
			{ statusCode: StatusCode.Forbidden },
		);
		expect(participantRepo.findBySessionId).not.toHaveBeenCalled();
	});

	it("returns not found before checking membership when the session is missing", async () => {
		const { service, sessionRepo, participantRepo } = context;
		sessionRepo.findById.mockResolvedValue(null);

		await expect(service.findById(sessionId, ownerId)).rejects.toMatchObject({
			statusCode: StatusCode.NotFound,
		});
		expect(participantRepo.hasParticipant).not.toHaveBeenCalled();
	});
});
