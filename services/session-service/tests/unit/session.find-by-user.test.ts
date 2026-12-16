import { beforeEach, describe, expect, it } from "vitest";
import {
	createdAt,
	ownerId,
	sessionId,
	sessionRow,
	setupSessionService,
} from "./session.fixtures";

describe("SessionService - find-by-user", () => {
	let context: ReturnType<typeof setupSessionService>;

	beforeEach(() => {
		context = setupSessionService();
	});

	it("looks up the requested user's sessions and maps every result", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.getSessionByUser.mockResolvedValue([
			sessionRow,
			{ ...sessionRow, id: "second-session" },
		]);

		const results = await service.findByUser(ownerId);

		expect(sessionRepo.getSessionByUser).toHaveBeenCalledWith(ownerId);
		expect(results).toMatchObject([
			{ id: sessionId, createdAt: createdAt.toISOString() },
			{ id: "second-session", createdAt: createdAt.toISOString() },
		]);
	});

	it("returns an empty array when the user has no sessions", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.getSessionByUser.mockResolvedValue([]);

		await expect(service.findByUser(ownerId)).resolves.toEqual([]);
	});
});
