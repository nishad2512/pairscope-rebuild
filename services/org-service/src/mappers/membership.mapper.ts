import type { Membership } from "@/interfaces/membership.interface";

export function toMembershipResponse(row: Membership) {
	return {
		id: row.id,
		userId: row.userId,
		orgId: row.orgId,
		role: row.role,
		isActive: row.isActive,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}

export type MembershipResponse = ReturnType<typeof toMembershipResponse>;
