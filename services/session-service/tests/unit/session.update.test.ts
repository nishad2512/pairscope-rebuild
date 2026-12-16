import { beforeEach, describe, expect, it } from "vitest";
import { StatusCode } from "../../src/utils/StatusEnum";
import {
	createdAt,
	ownerId,
	participantId,
	sessionId,
	sessionRow,
	setupSessionService,
} from "./session.fixtures";

const changes = { title: "Revised session" };

describe("SessionService - update", () => {
	let context: ReturnType<typeof setupSessionService>;

	beforeEach(() => {
		context = setupSessionService();
	});

	it("allows the owner to update the session", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.findById.mockResolvedValue(sessionRow);
		sessionRepo.updateOwned.mockResolvedValue({ ...sessionRow, ...changes });

		await expect(
			service.update(sessionId, ownerId, changes),
		).resolves.toMatchObject({
			title: changes.title,
			createdAt: createdAt.toISOString(),
		});
		expect(sessionRepo.updateOwned).toHaveBeenCalledWith(
			sessionId,
			ownerId,
			changes,
		);
	});

	it("rejects a participant before attempting the write", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.findById.mockResolvedValue(sessionRow);

		await expect(
			service.update(sessionId, participantId, changes),
		).rejects.toMatchObject({ statusCode: StatusCode.Forbidden });
		expect(sessionRepo.updateOwned).not.toHaveBeenCalled();
	});

	it("returns not found when the session is missing", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.findById.mockResolvedValue(null);

		await expect(
			service.update(sessionId, ownerId, changes),
		).rejects.toMatchObject({ statusCode: StatusCode.NotFound });
		expect(sessionRepo.updateOwned).not.toHaveBeenCalled();
	});

	it("returns not found when the owner-scoped write affects no row", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.findById.mockResolvedValue(sessionRow);
		sessionRepo.updateOwned.mockResolvedValue(null);

		await expect(
			service.update(sessionId, ownerId, changes),
		).rejects.toMatchObject({ statusCode: StatusCode.NotFound });
		expect(sessionRepo.updateOwned).toHaveBeenCalledWith(
			sessionId,
			ownerId,
			changes,
		);
	});
});
