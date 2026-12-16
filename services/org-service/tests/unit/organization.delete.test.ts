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

	it("uses the same transaction for the owner-scoped delete and membership cleanup", async () => {
		const { service, orgRepo, memberRepo, tx } = context;
		orgRepo.findById.mockResolvedValue(organization);
		orgRepo.deleteOwned.mockResolvedValue(true);

		await expect(service.delete(orgId, ownerId)).resolves.toBe(true);
		expect(orgRepo.deleteOwned).toHaveBeenCalledWith(orgId, ownerId, tx);
		expect(memberRepo.deleteByOrganization).toHaveBeenCalledWith(orgId, tx);
	});

	it("rejects a non-owner without deleting", async () => {
		const { service, orgRepo, memberRepo } = context;
		orgRepo.findById.mockResolvedValue(organization);

		await expect(service.delete(orgId, memberId)).rejects.toMatchObject({
			statusCode: StatusCode.Forbidden,
		});
		expect(orgRepo.deleteOwned).not.toHaveBeenCalled();
		expect(memberRepo.deleteByOrganization).not.toHaveBeenCalled();
	});

	it("returns not found for a missing organization", async () => {
		const { service, orgRepo } = context;
		orgRepo.findById.mockResolvedValue(null);

		await expect(service.delete(orgId, ownerId)).rejects.toMatchObject({
			statusCode: StatusCode.NotFound,
		});
		expect(orgRepo.deleteOwned).not.toHaveBeenCalled();
	});

	it("leaves memberships alone if no organization row was deleted", async () => {
		const { service, orgRepo, memberRepo } = context;
		orgRepo.findById.mockResolvedValue(organization);
		orgRepo.deleteOwned.mockResolvedValue(false);

		await expect(service.delete(orgId, ownerId)).rejects.toMatchObject({
			statusCode: StatusCode.NotFound,
		});
		expect(memberRepo.deleteByOrganization).not.toHaveBeenCalled();
	});

	it("propagates a membership cleanup failure to the transaction wrapper", async () => {
		const { service, orgRepo, memberRepo } = context;
		orgRepo.findById.mockResolvedValue(organization);
		orgRepo.deleteOwned.mockResolvedValue(true);
		const error = new Error("Membership cleanup failed");
		memberRepo.deleteByOrganization.mockRejectedValue(error);

		await expect(service.delete(orgId, ownerId)).rejects.toBe(error);
	});
});
