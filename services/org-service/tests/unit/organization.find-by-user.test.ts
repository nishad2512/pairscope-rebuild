import { beforeEach, describe, expect, it } from "vitest";
import {
	now,
	organization,
	orgId,
	ownerId,
	setupOrganizationService,
} from "./organization.fixtures";

describe("OrganizationService - find-by-user", () => {
	let context: ReturnType<typeof setupOrganizationService>;

	beforeEach(() => {
		context = setupOrganizationService();
	});

	it("maps each organization returned for the requested user", async () => {
		const { service, orgRepo } = context;
		orgRepo.findByUser.mockResolvedValue([
			organization,
			{ ...organization, id: "second-org" },
		]);

		const result = await service.findByUser(ownerId);

		expect(orgRepo.findByUser).toHaveBeenCalledWith(ownerId);
		expect(result).toMatchObject([
			{ id: orgId, updatedAt: now.toISOString() },
			{ id: "second-org", updatedAt: now.toISOString() },
		]);
	});

	it("returns an empty list for a user with no organizations", async () => {
		const { service, orgRepo } = context;
		orgRepo.findByUser.mockResolvedValue([]);

		await expect(service.findByUser(ownerId)).resolves.toEqual([]);
	});
});
