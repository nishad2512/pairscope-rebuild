import { vi } from "vitest";
import { mock } from "vitest-mock-extended";
import { withTransaction } from "@/database/transaction-manager";
import type { Transaction } from "@/database/types";
import type { IIdempotencyRepository } from "@/interfaces/idempotency.inteface";
import type {
	IMembershipRepository,
	Membership,
} from "@/interfaces/membership.interface";
import type {
	IOrganizationRepository,
	Organization,
} from "@/interfaces/organization.interface";
import { OrganizationService } from "@/services/organization.service";

export const orgId = "organization-id";
export const ownerId = "owner-id";
export const memberId = "member-id";
export const now = new Date("2026-01-01T00:00:00.000Z");

export const organization: Organization = {
	id: orgId,
	name: "PairScope Team",
	slug: "pairscope-team",
	ownerId,
	tier: "free",
	tierId: null,
	isActive: true,
	createdAt: now,
	updatedAt: now,
};
export const membership: Membership = {
	id: "membership-id",
	userId: ownerId,
	orgId,
	role: "OWNER",
	isActive: true,
	createdAt: now,
	updatedAt: now,
};

export function setupOrganizationService() {
	const orgRepo = mock<IOrganizationRepository>();
	const memberRepo = mock<IMembershipRepository>();
	const idempotencyRepo = mock<IIdempotencyRepository>();
	const tx = mock<Transaction>();
	vi.mocked(withTransaction)
		.mockReset()
		.mockImplementation((run) => run(tx));
	const service = new OrganizationService(orgRepo, memberRepo, idempotencyRepo);
	return { service, orgRepo, memberRepo, idempotencyRepo, tx };
}
