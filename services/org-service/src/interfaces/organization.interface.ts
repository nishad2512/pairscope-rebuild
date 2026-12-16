import type { Request, Response } from "express";
import type { Transaction } from "@/database/types";
import type { MembershipResponse } from "@/mappers/membership.mapper";
import type { OrganizationResponse } from "@/mappers/organization.mapper";
import type {
	CreateOrgDTO,
	UpdateOrgDTO,
} from "@/validators/organization.validator";
import { organizations } from "@/database/models";
import { IBaseRepository } from "./base.interface";

export type Organization = typeof organizations.$inferSelect;
export type OrganizationInsert = typeof organizations.$inferInsert;
export type OrganizationUpdate = Partial<typeof organizations.$inferInsert>;

export interface IOrganizationRepository
	extends IBaseRepository<
		Organization,
		OrganizationInsert,
		OrganizationUpdate
	> {
	findByUser(userId: string): Promise<Organization[]>;
	updateOwned(
		id: string,
		ownerId: string,
		dto: UpdateOrgDTO,
	): Promise<Organization | null>;
	deleteOwned(id: string, ownerId: string, tx: Transaction): Promise<boolean>;
}

export interface IOrganizationService {
	create(
		dto: CreateOrgDTO,
		userId: string,
		key: string,
	): Promise<{
		statusCode: number;
		data: {
			organization: OrganizationResponse;
			membership: MembershipResponse;
		};
	}>;
	update(
		id: string,
		userId: string,
		dto: UpdateOrgDTO,
	): Promise<OrganizationResponse>;
	findById(id: string, userId: string): Promise<OrganizationResponse>;
	delete(id: string, userId: string): Promise<boolean>;
	findByUser(userId: string): Promise<OrganizationResponse[]>;
}

export interface IOrganizationController {
	create(req: Request, res: Response): Promise<void>;
	update(req: Request, res: Response): Promise<void>;
	delete(req: Request, res: Response): Promise<void>;
	organization(req: Request, res: Response): Promise<void>;
	organizationsByUser(req: Request, res: Response): Promise<void>;
}
