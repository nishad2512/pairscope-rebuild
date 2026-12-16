import { and, eq, exists, or, sql } from "drizzle-orm";
import { db } from "@/config/db";
import type { Transaction } from "@/database/types";
import type { UpdateOrgDTO } from "@/validators/organization.validator";
import type { Organization } from "@/interfaces/organization.interface";
import { organizations, memberships } from "@/database/models";
import { BaseRepository } from "./base.repository";
import {
	IOrganizationRepository,
	OrganizationInsert,
	OrganizationUpdate,
} from "@/interfaces/organization.interface";

export class OrganizationRepository
	extends BaseRepository<
		typeof organizations,
		OrganizationInsert,
		OrganizationUpdate
	>
	implements IOrganizationRepository
{
	constructor() {
		super(organizations, organizations.id);
	}

	findByUser(userId: string): Promise<Organization[]> {
		return db
			.select()
			.from(organizations)
			.where(
				or(
					eq(organizations.ownerId, userId),
					exists(
						db
							.select({ membership: sql`1` })
							.from(memberships)
							.where(
								and(
									eq(memberships.orgId, organizations.id),
									eq(memberships.userId, userId),
									eq(memberships.isActive, true),
								),
							),
					),
				),
			);
	}

	async updateOwned(
		id: string,
		ownerId: string,
		dto: UpdateOrgDTO,
	): Promise<Organization | null> {
		const [row] = await db
			.update(organizations)
			.set(dto)
			.where(and(eq(organizations.id, id), eq(organizations.ownerId, ownerId)))
			.returning();
		return row ?? null;
	}

	async deleteOwned(
		id: string,
		ownerId: string,
		tx: Transaction,
	): Promise<boolean> {
		const rows = await tx
			.delete(organizations)
			.where(and(eq(organizations.id, id), eq(organizations.ownerId, ownerId)))
			.returning({ id: organizations.id });
		return rows.length > 0;
	}
}
