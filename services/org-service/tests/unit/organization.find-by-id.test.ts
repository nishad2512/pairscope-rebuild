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

describe("OrganizationService - find-by-id", () => {
	let context: ReturnType<typeof setupOrganizationService>;

	beforeEach(() => {
		context = setupOrganizationService();
	});

	it("returns mapped details to the owner without a membership lookup", async () => {
		const { service, orgRepo, memberRepo } = context;
		orgRepo.findById.mockResolvedValue(organization);

		await expect(service.findById(orgId, ownerId)).resolves.toMatchObject({
			id: orgId,
			createdAt: now.toISOString(),
		});
		expect(memberRepo.hasActiveMember).not.toHaveBeenCalled();
	});

	it("lets an active member read organization details", async () => {
		const { service, orgRepo, memberRepo } = context;
		orgRepo.findById.mockResolvedValue(organization);
		memberRepo.hasActiveMember.mockResolvedValue(true);

		await expect(service.findById(orgId, memberId)).resolves.toMatchObject({
			id: orgId,
		});
		expect(memberRepo.hasActiveMember).toHaveBeenCalledWith(orgId, memberId);
	});

	it("rejects users without active membership", async () => {
		const { service, orgRepo, memberRepo } = context;
		orgRepo.findById.mockResolvedValue(organization);
		memberRepo.hasActiveMember.mockResolvedValue(false);

		await expect(service.findById(orgId, memberId)).rejects.toMatchObject({
			statusCode: StatusCode.Forbidden,
		});
	});

	it("returns not found without checking membership if the organization is missing", async () => {
		const { service, orgRepo, memberRepo } = context;
		orgRepo.findById.mockResolvedValue(null);

		await expect(service.findById(orgId, ownerId)).rejects.toMatchObject({
			statusCode: StatusCode.NotFound,
		});
		expect(memberRepo.hasActiveMember).not.toHaveBeenCalled();
	});
});
