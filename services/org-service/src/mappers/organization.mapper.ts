import type { Organization } from "@/interfaces/organization.interface";

export function toOrganizationResponse(row: Organization) {
	return {
		id: row.id,
		name: row.name,
		slug: row.slug,
		tier: row.tier,
		tierId: row.tierId,
		ownerId: row.ownerId,
		isActive: row.isActive,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}

export type OrganizationResponse = ReturnType<typeof toOrganizationResponse>;
