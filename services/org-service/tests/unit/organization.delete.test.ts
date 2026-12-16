import { beforeEach, describe, expect, it } from "vitest";
import { StatusCode } from "@/utils/StatusEnum";
import {
	memberId,
	organization,
	orgId,
	ownerId,
	setupOrganizationService,
} from "./organization.fixtures";

describe("OrganizationService - delete", () => {
	let context: ReturnType<typeof setupOrganizationService>;

	beforeEach(() => {
		context = setupOrganizationService();
	});

	it("deletes the organization through the owner-scoped repository method", async () => {
		const { service, orgRepo, tx } = context;
		orgRepo.findById.mockResolvedValue(organization);
		orgRepo.deleteOwned.mockResolvedValue(true);

		await expect(service.delete(orgId, ownerId)).resolves.toBe(true);
		expect(orgRepo.deleteOwned).toHaveBeenCalledWith(orgId, ownerId, tx);
	});

	it("rejects a non-owner without deleting", async () => {
		const { service, orgRepo } = context;
		orgRepo.findById.mockResolvedValue(organization);

		await expect(service.delete(orgId, memberId)).rejects.toMatchObject({
			statusCode: StatusCode.Forbidden,
		});
		expect(orgRepo.deleteOwned).not.toHaveBeenCalled();
	});

	it("returns not found for a missing organization", async () => {
		const { service, orgRepo } = context;
		orgRepo.findById.mockResolvedValue(null);

		await expect(service.delete(orgId, ownerId)).rejects.toMatchObject({
			statusCode: StatusCode.NotFound,
		});
		expect(orgRepo.deleteOwned).not.toHaveBeenCalled();
	});

	it("returns not found when no organization row was deleted", async () => {
		const { service, orgRepo } = context;
		orgRepo.findById.mockResolvedValue(organization);
		orgRepo.deleteOwned.mockResolvedValue(false);

		await expect(service.delete(orgId, ownerId)).rejects.toMatchObject({
			statusCode: StatusCode.NotFound,
		});
	});

});
