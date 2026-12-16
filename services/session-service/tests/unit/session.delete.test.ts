import { beforeEach, describe, expect, it } from "vitest";
import { StatusCode } from "../../src/utils/StatusEnum";
import {
	ownerId,
	participantId,
	sessionId,
	sessionRow,
	setupSessionService,
} from "./session.fixtures";

describe("SessionService - delete", () => {
	let context: ReturnType<typeof setupSessionService>;

	beforeEach(() => {
		context = setupSessionService();
	});

	it("allows the owner to delete the session", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.findById.mockResolvedValue(sessionRow);
		sessionRepo.deleteOwned.mockResolvedValue(true);

		await expect(service.delete(sessionId, ownerId)).resolves.toBe(true);
		expect(sessionRepo.deleteOwned).toHaveBeenCalledWith(sessionId, ownerId);
	});

	it("rejects a participant before attempting the write", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.findById.mockResolvedValue(sessionRow);

		await expect(
			service.delete(sessionId, participantId),
		).rejects.toMatchObject({ statusCode: StatusCode.Forbidden });
		expect(sessionRepo.deleteOwned).not.toHaveBeenCalled();
	});

	it("returns not found when the session is missing", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.findById.mockResolvedValue(null);

		await expect(service.delete(sessionId, ownerId)).rejects.toMatchObject({
			statusCode: StatusCode.NotFound,
		});
		expect(sessionRepo.deleteOwned).not.toHaveBeenCalled();
	});

	it("returns not found when the owner-scoped write affects no row", async () => {
		const { service, sessionRepo } = context;
		sessionRepo.findById.mockResolvedValue(sessionRow);
		sessionRepo.deleteOwned.mockResolvedValue(false);

		await expect(service.delete(sessionId, ownerId)).rejects.toMatchObject({
			statusCode: StatusCode.NotFound,
		});
		expect(sessionRepo.deleteOwned).toHaveBeenCalledWith(sessionId, ownerId);
	});
});
