import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mock } from "vitest-mock-extended";
import { withTransaction } from "../../src/database/transaction-manager";
import type { Transaction } from "../../src/database/types";
import type { Idempotency } from "../../src/interfaces/idempotency.inteface";
import { StatusCode } from "../../src/utils/StatusEnum";
import type { CreateSessionDTO } from "../../src/validators/session.validator";
import {
	createdAt,
	ownerId,
	ownerParticipant,
	sessionId,
	sessionRow,
	setupSessionService,
} from "./session.fixtures";

const dto: CreateSessionDTO = {
	title: "Pairing session",
	sessionType: "COLLABORATION",
	language: "typescript",
};
const key = "request-1";
const expiresAt = new Date("2026-01-02T00:00:00.000Z");

describe("SessionService - Create", () => {
	let context: ReturnType<typeof setupSessionService>;
	let transaction: Transaction;

	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(createdAt);
		context = setupSessionService();
		transaction = mock<Transaction>();
		vi.mocked(withTransaction)
			.mockReset()
			.mockImplementation((run) => run(transaction));
		context.idempotencyRepo.findByKey.mockResolvedValue(null);
		context.idempotencyRepo.create.mockImplementation(async (record) => ({
			id: "key-id",
			statusCode: null,
			responseBody: null,
			createdAt,
			updatedAt: createdAt,
			key: record.key,
			userId: record.userId,
			operation: record.operation,
			requestHash: record.requestHash,
			expiresAt: record.expiresAt,
		}));
		context.sessionRepo.create.mockResolvedValue(sessionRow);
		context.participantRepo.create.mockResolvedValue(ownerParticipant);
	});

	afterEach(() => vi.useRealTimers());

	async function storedRequest(): Promise<Idempotency> {
		const result = await context.service.create(dto, ownerId, key);
		const [record] = context.idempotencyRepo.create.mock.calls[0]!;
		return {
			id: "key-id",
			key,
			userId: ownerId,
			operation: "CREATE_SESSION",
			requestHash: record.requestHash,
			expiresAt,
			statusCode: result.statusCode,
			responseBody: result.data,
			createdAt,
			updatedAt: createdAt,
		};
	}

	it("creates a live session, adds the owner, and stores the response in one transaction", async () => {
		const { service, idempotencyRepo, sessionRepo, participantRepo } = context;

		const result = await service.create(dto, ownerId, key);

		expect(result.statusCode).toBe(StatusCode.Created);
		expect(result.data.session).toMatchObject({
			id: sessionId,
			status: "LIVE",
			startedAt: createdAt.toISOString(),
		});
		expect(result.data.participant).toMatchObject({
			sessionId,
			userId: ownerId,
			role: "OWNER",
			createdAt: createdAt.toISOString(),
		});
		expect(idempotencyRepo.findByKey).toHaveBeenCalledWith(
			key,
			ownerId,
			"CREATE_SESSION",
		);
		expect(idempotencyRepo.create).toHaveBeenCalledWith(
			expect.objectContaining({ key, userId: ownerId, expiresAt }),
			transaction,
		);
		expect(sessionRepo.create).toHaveBeenCalledWith(
			expect.objectContaining({
				...dto,
				creatorId: ownerId,
				status: "LIVE",
				scheduledAt: null,
				startedAt: createdAt,
			}),
			transaction,
		);
		expect(participantRepo.create).toHaveBeenCalledWith(
			{ sessionId, userId: ownerId, displayName: "creator", role: "OWNER" },
			transaction,
		);
		expect(idempotencyRepo.update).toHaveBeenCalledWith(
			"key-id",
			{
				statusCode: StatusCode.Created,
				responseBody: { session: sessionRow, participant: ownerParticipant },
			},
			transaction,
		);
	});

	it("creates a scheduled session without setting its start time", async () => {
		const { service, sessionRepo } = context;
		const scheduledAt = new Date("2026-01-02T12:00:00.000Z");
		sessionRepo.create.mockResolvedValue({
			...sessionRow,
			scheduledAt,
			status: "SCHEDULED",
			startedAt: null,
		});

		const result = await service.create({ ...dto, scheduledAt }, ownerId, key);

		expect(sessionRepo.create).toHaveBeenCalledWith(
			expect.objectContaining({
				scheduledAt,
				status: "SCHEDULED",
				startedAt: null,
			}),
			transaction,
		);
		expect(result.data.session).toMatchObject({
			scheduledAt: scheduledAt.toISOString(),
			startedAt: null,
			status: "SCHEDULED",
		});
	});

	it("replays a completed request with the same payload without writing again", async () => {
		const { service, sessionRepo, idempotencyRepo, participantRepo } = context;
		const stored = await storedRequest();
		idempotencyRepo.findByKey.mockResolvedValue(stored);
		const reorderedDto = {
			language: dto.language,
			title: dto.title,
			sessionType: dto.sessionType,
		};

		const result = await service.create(reorderedDto, ownerId, key);

		expect(result).toEqual({
			statusCode: stored.statusCode,
			data: stored.responseBody,
		});
		expect(idempotencyRepo.create).toHaveBeenCalledTimes(1);
		expect(sessionRepo.create).toHaveBeenCalledTimes(1);
		expect(participantRepo.create).toHaveBeenCalledTimes(1);
		expect(idempotencyRepo.update).toHaveBeenCalledTimes(1);
	});

	it("rejects a reused key when its payload differs", async () => {
		const { service, idempotencyRepo, sessionRepo } = context;
		idempotencyRepo.findByKey.mockResolvedValue(await storedRequest());

		await expect(
			service.create({ ...dto, title: "Different title" }, ownerId, key),
		).rejects.toMatchObject({ statusCode: StatusCode.BadRequest });
		expect(sessionRepo.create).toHaveBeenCalledTimes(1);
	});

	it.each([{ statusCode: null }, { responseBody: null }])(
		"rejects an incomplete request with %j",
		async (incomplete) => {
			const { service, idempotencyRepo, sessionRepo } = context;
			idempotencyRepo.findByKey.mockResolvedValue({
				...(await storedRequest()),
				...incomplete,
			});

			await expect(service.create(dto, ownerId, key)).rejects.toMatchObject({
				statusCode: StatusCode.Conflict,
			});
			expect(sessionRepo.create).toHaveBeenCalledTimes(1);
		},
	);

	it("propagates a participant write failure without recording a completed response", async () => {
		const { service, participantRepo, idempotencyRepo } = context;
		const failure = new Error("Participant insert failed");
		participantRepo.create.mockRejectedValue(failure);

		await expect(service.create(dto, ownerId, key)).rejects.toBe(failure);
		expect(idempotencyRepo.update).not.toHaveBeenCalled();
	});
});
