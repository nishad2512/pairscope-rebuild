import { beforeEach, describe, expect, it } from "vitest";
import { StatusCode } from "@/utils/StatusEnum";
import {
	memberId,
	now,
	organization,
	orgId,
	ownerId,
	setupOrganizationService,
} from "./organization.fixtures";

describe("OrganizationService - update", () => {
	let context: ReturnType<typeof setupOrganizationService>;

	beforeEach(() => {
		context = setupOrganizationService();
	});

	it("applies the changes using an owner-scoped write and returns mapped data", async () => {
		const { service, orgRepo } = context;
		const changes = { name: "Updated name" };
		orgRepo.findById.mockResolvedValue(organization);
		orgRepo.updateOwned.mockResolvedValue({ ...organization, ...changes });

		await expect(
			service.update(orgId, ownerId, changes),
		).resolves.toMatchObject({ ...changes, updatedAt: now.toISOString() });
		expect(orgRepo.updateOwned).toHaveBeenCalledWith(orgId, ownerId, changes);
	});

	it("rejects a non-owner without writing", async () => {
		const { service, orgRepo } = context;
		orgRepo.findById.mockResolvedValue(organization);

		await expect(
			service.update(orgId, memberId, { name: "Updated name" }),
		).rejects.toMatchObject({ statusCode: StatusCode.Forbidden });
		expect(orgRepo.updateOwned).not.toHaveBeenCalled();
	});

	it("returns not found when the organization is missing", async () => {
		const { service, orgRepo } = context;
		orgRepo.findById.mockResolvedValue(null);

		await expect(
			service.update(orgId, ownerId, { name: "Updated name" }),
		).rejects.toMatchObject({ statusCode: StatusCode.NotFound });
		expect(orgRepo.updateOwned).not.toHaveBeenCalled();
	});

	it("returns not found when the organization disappears before the write", async () => {
		const { service, orgRepo } = context;
		orgRepo.findById.mockResolvedValue(organization);
		orgRepo.updateOwned.mockResolvedValue(null);

		await expect(
			service.update(orgId, ownerId, { name: "Updated name" }),
		).rejects.toMatchObject({ statusCode: StatusCode.NotFound });
	});
});
