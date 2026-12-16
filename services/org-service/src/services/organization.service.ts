import { createHash } from "node:crypto";
import { inject, injectable } from "tsyringe";
import { withTransaction } from "@/database/transaction-manager";
import type { IIdempotencyRepository } from "@/interfaces/idempotency.inteface";
import type { IMembershipRepository } from "@/interfaces/membership.interface";
import type {
	IOrganizationRepository,
	IOrganizationService,
} from "@/interfaces/organization.interface";
import {
	type MembershipResponse,
	toMembershipResponse,
} from "@/mappers/membership.mapper";
import {
	type OrganizationResponse,
	toOrganizationResponse,
} from "@/mappers/organization.mapper";
import AppError from "@/utils/AppError";
import { orgTokens } from "@/utils/injection-tokens";
import { StatusCode } from "@/utils/StatusEnum";
import type {
	CreateOrgDTO,
	UpdateOrgDTO,
} from "@/validators/organization.validator";

interface CreatedOrganization {
	organization: OrganizationResponse;
	membership: MembershipResponse;
}

@injectable()
export class OrganizationService implements IOrganizationService {
	constructor(
		@inject(orgTokens.organizationRepository)
		private readonly orgRepo: IOrganizationRepository,
		@inject(orgTokens.membershipRepository)
		private readonly membershipRepo: IMembershipRepository,
		@inject(orgTokens.idempotencyRepository)
		private readonly idempotencyRepo: IIdempotencyRepository,
	) {}

	async create(
		dto: CreateOrgDTO,
		userId: string,
		key: string,
	): Promise<{
		statusCode: number;
		data: {
			organization: OrganizationResponse;
			membership: MembershipResponse;
		};
	}> {
		const operation = "CREATE_ORGANIZATION";
		const { name, slug } = dto;
		const requestHash = createHash("sha256")
			.update(JSON.stringify({ name, slug }))
			.digest("hex");

		return withTransaction(async (tx) => {
			const claim = await this.idempotencyRepo.claim(
				{
					key,
					userId,
					operation,
					requestHash,
					expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
				},
				tx,
			);

			if (!claim) {
				const existing = await this.idempotencyRepo.findByKey(
					key,
					userId,
					operation,
					tx,
				);
				if (existing && existing.requestHash !== requestHash) {
					throw new AppError(
						StatusCode.BadRequest,
						"Idempotency key cannot be reused with a different request payload",
					);
				}
				if (
					!existing ||
					existing.statusCode === null ||
					existing.responseBody === null
				) {
					throw new AppError(
						StatusCode.Conflict,
						"A request with this idempotency key is already in progress",
					);
				}
				return {
					statusCode: existing.statusCode,
					data: existing.responseBody as CreatedOrganization,
				};
			}

			const organization = await this.orgRepo.create(
				{ name, slug, ownerId: userId },
				tx,
			);
			const membership = await this.membershipRepo.create(
				{ orgId: organization.id, userId, role: "OWNER" },
				tx,
			);
			const data = {
				organization: toOrganizationResponse(organization),
				membership: toMembershipResponse(membership),
			};
			await this.idempotencyRepo.update(
				claim.id,
				{
					statusCode: StatusCode.Created,
					responseBody: data,
				},
				tx,
			);
			return { statusCode: StatusCode.Created, data };
		});
	}

	private async getOrganization(id: string) {
		const org = await this.orgRepo.findById(id);
		if (!org) throw new AppError(StatusCode.NotFound, "Organization not found");
		return org;
	}

	private async requireOwner(id: string, userId: string) {
		const org = await this.getOrganization(id);
		if (org.ownerId !== userId) {
			throw new AppError(
				StatusCode.Forbidden,
				"Only the organization owner can modify it",
			);
		}
	}

	async findById(id: string, userId: string): Promise<OrganizationResponse> {
		const org = await this.getOrganization(id);
		if (
			org.ownerId !== userId &&
			!(await this.membershipRepo.hasActiveMember(id, userId))
		) {
			throw new AppError(
				StatusCode.Forbidden,
				"You do not have access to this organization",
			);
		}
		return toOrganizationResponse(org);
	}

	async findByUser(userId: string): Promise<OrganizationResponse[]> {
		return (await this.orgRepo.findByUser(userId)).map(toOrganizationResponse);
	}

	async update(
		id: string,
		userId: string,
		dto: UpdateOrgDTO,
	): Promise<OrganizationResponse> {
		await this.requireOwner(id, userId);
		const org = await this.orgRepo.updateOwned(id, userId, dto);
		if (!org) throw new AppError(StatusCode.NotFound, "Organization not found");
		return toOrganizationResponse(org);
	}

	async delete(id: string, userId: string): Promise<boolean> {
		await this.requireOwner(id, userId);
		return withTransaction(async (tx) => {
			if (!(await this.orgRepo.deleteOwned(id, userId, tx))) {
				throw new AppError(StatusCode.NotFound, "Organization not found");
			}
			return true;
		});
	}
}
