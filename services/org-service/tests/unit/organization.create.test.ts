import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Idempotency } from "@/interfaces/idempotency.inteface";
import { StatusCode } from "@/utils/StatusEnum";
import {
	membership,
	now,
	organization,
	orgId,
	ownerId,
	setupOrganizationService,
} from "./organization.fixtures";

const dto = { name: organization.name, slug: organization.slug };
const key = "request-key";
const operation = "CREATE_ORGANIZATION";
const requestHash = createHash("sha256")
	.update(JSON.stringify(dto))
	.digest("hex");
const claim: Idempotency = {
	id: "claim-id",
	userId: ownerId,
	key,
	operation,
	requestHash,
	statusCode: null,
	responseBody: null,
	expiresAt: now,
	createdAt: now,
	updatedAt: now,
};
const storedData = {
	organization: {
		...organization,
		createdAt: now.toISOString(),
		updatedAt: now.toISOString(),
	},
	membership: {
		...membership,
		createdAt: now.toISOString(),
		updatedAt: now.toISOString(),
	},
};

describe("OrganizationService - Create", () => {
	let context: ReturnType<typeof setupOrganizationService>;

	beforeEach(() => {
		context = setupOrganizationService();
		context.idempotencyRepo.claim.mockResolvedValue(claim);
		context.orgRepo.create.mockResolvedValue(organization);
		context.memberRepo.create.mockResolvedValue(membership);
		context.idempotencyRepo.update.mockResolvedValue(claim);
	});

	it("creates the organization and owner membership and stores mapped data in the same transaction", async () => {
		const { service, orgRepo, memberRepo, idempotencyRepo, tx } = context;

		const result = await service.create(dto, ownerId, key);

		expect(result).toEqual({
			statusCode: StatusCode.Created,
			data: storedData,
		});
		expect(idempotencyRepo.claim).toHaveBeenCalledWith(
			expect.objectContaining({ key, userId: ownerId, operation, requestHash }),
			tx,
		);
		expect(orgRepo.create).toHaveBeenCalledWith({ ...dto, ownerId }, tx);
		expect(memberRepo.create).toHaveBeenCalledWith(
			{ orgId, userId: ownerId, role: "OWNER" },
			tx,
		);
		expect(idempotencyRepo.update).toHaveBeenCalledWith(
			claim.id,
			{
				statusCode: StatusCode.Created,
				responseBody: storedData,
			},
			tx,
		);
	});

	it("replays a matching completed request without creating another organization", async () => {
		const { service, orgRepo, memberRepo, idempotencyRepo, tx } = context;
		idempotencyRepo.claim.mockResolvedValue(null);
		idempotencyRepo.findByKey.mockResolvedValue({
			...claim,
			statusCode: StatusCode.Created,
			responseBody: storedData,
		});

		await expect(service.create(dto, ownerId, key)).resolves.toEqual({
			statusCode: StatusCode.Created,
			data: storedData,
		});
		expect(idempotencyRepo.findByKey).toHaveBeenCalledWith(
			key,
			ownerId,
			operation,
			tx,
		);
		expect(orgRepo.create).not.toHaveBeenCalled();
		expect(memberRepo.create).not.toHaveBeenCalled();
		expect(idempotencyRepo.update).not.toHaveBeenCalled();
	});

	it("rejects a reused key with a different payload", async () => {
		const { service, orgRepo, idempotencyRepo } = context;
		idempotencyRepo.claim.mockResolvedValue(null);
		idempotencyRepo.findByKey.mockResolvedValue({
			...claim,
			requestHash: "different",
		});

		await expect(service.create(dto, ownerId, key)).rejects.toMatchObject({
			statusCode: StatusCode.BadRequest,
		});
		expect(orgRepo.create).not.toHaveBeenCalled();
	});

	it("rejects an incomplete request", async () => {
		const { service, orgRepo, idempotencyRepo } = context;
		idempotencyRepo.claim.mockResolvedValue(null);
		idempotencyRepo.findByKey.mockResolvedValue(claim);

		await expect(service.create(dto, ownerId, key)).rejects.toMatchObject({
			statusCode: StatusCode.Conflict,
		});
		expect(orgRepo.create).not.toHaveBeenCalled();
	});

	it("propagates a membership failure without recording a completed response", async () => {
		const { service, memberRepo, idempotencyRepo } = context;
		const error = new Error("Membership insert failed");
		memberRepo.create.mockRejectedValue(error);

		await expect(service.create(dto, ownerId, key)).rejects.toBe(error);
		expect(idempotencyRepo.update).not.toHaveBeenCalled();
	});
});
