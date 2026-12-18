import { beforeEach, describe, expect, it } from "vitest";
import {
	createdAt,
	ownerId,
	outsiderId,
	sessionId,
	sessionRow,
	setupSessionService,
} from "./session.fixtures";

describe("SessionService - find-by-user", () => {
	let context: ReturnType<typeof setupSessionService>;

	beforeEach(() => {
		context = setupSessionService();
	});

	it("maps owned and joined sessions returned for the requested participant", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.getSessionByUser.mockResolvedValue([
			sessionRow,
			{ ...sessionRow, id: "second-session", creatorId: outsiderId },
		]);

		const results = await service.findByUser(ownerId);

		expect(sessionRepo.getSessionByUser).toHaveBeenCalledWith(ownerId);
		expect(results).toMatchObject([
			{ id: sessionId, createdAt: createdAt.toISOString() },
			{
				id: "second-session",
				creatorId: outsiderId,
				createdAt: createdAt.toISOString(),
			},
		]);
	});

	it("returns an empty array when the user has no sessions", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.getSessionByUser.mockResolvedValue([]);

		await expect(service.findByUser(ownerId)).resolves.toEqual([]);
	});
});
