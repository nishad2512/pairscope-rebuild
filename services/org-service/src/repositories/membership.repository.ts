import { and, eq } from "drizzle-orm";
import { db } from "@/config/db";
import type { Transaction } from "@/database/types";
import { memberships } from "@/database/models";
import { BaseRepository } from "./base.repository";
import {
	IMembershipRepository,
	MembershipInsert,
	MembershipUpdate,
} from "@/interfaces/membership.interface";

export class MembershipRepository
	extends BaseRepository<typeof memberships, MembershipInsert, MembershipUpdate>
	implements IMembershipRepository
{
	constructor() {
		super(memberships, memberships.id);
	}

	async hasActiveMember(orgId: string, userId: string): Promise<boolean> {
		const [row] = await db
			.select({ id: memberships.id })
			.from(memberships)
			.where(
				and(
					eq(memberships.orgId, orgId),
					eq(memberships.userId, userId),
					eq(memberships.isActive, true),
				),
			)
			.limit(1);
		return row !== undefined;
	}

	async deleteByOrganization(orgId: string, tx: Transaction): Promise<void> {
		await tx.delete(memberships).where(eq(memberships.orgId, orgId));
	}
}
