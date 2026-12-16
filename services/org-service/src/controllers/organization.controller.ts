import type { Request, Response } from "express";
import { inject, injectable } from "tsyringe";
import type {
	IOrganizationController,
	IOrganizationService,
} from "@/interfaces/organization.interface";
import { successResponse } from "@/mappers/response.mapper";
import AppError from "@/utils/AppError";
import { orgTokens } from "@/utils/injection-tokens";
import { StatusCode } from "@/utils/StatusEnum";
import { orgParamsSchema } from "@/validators/organization.validator";

@injectable()
export class OrganizationController implements IOrganizationController {
	constructor(
		@inject(orgTokens.organizationService)
		private readonly service: IOrganizationService,
	) {}

	async create(req: Request, res: Response): Promise<void> {
		const key = req.get("idempotency-key")?.trim();
		if (!key)
			throw new AppError(StatusCode.BadRequest, "Idempotency key is required");
		const result = await this.service.create(req.body, req.user!.userId, key);
		res
			.status(result.statusCode)
			.json(successResponse("Organization created successfully", result.data));
	}

	async organization(req: Request, res: Response): Promise<void> {
		const { orgId } = orgParamsSchema.parse(req.params);
		const data = await this.service.findById(orgId, req.user!.userId);
		res
			.status(StatusCode.Ok)
			.json(successResponse("Organization fetched successfully", data));
	}

	async organizationsByUser(req: Request, res: Response): Promise<void> {
		const data = await this.service.findByUser(req.user!.userId);
		res
			.status(StatusCode.Ok)
			.json(successResponse("Organizations fetched successfully", data));
	}

	async update(req: Request, res: Response): Promise<void> {
		const { orgId } = orgParamsSchema.parse(req.params);
		const data = await this.service.update(orgId, req.user!.userId, req.body);
		res
			.status(StatusCode.Ok)
			.json(successResponse("Organization updated successfully", data));
	}

	async delete(req: Request, res: Response): Promise<void> {
		const { orgId } = orgParamsSchema.parse(req.params);
		const deleted = await this.service.delete(orgId, req.user!.userId);
		res
			.status(StatusCode.Ok)
			.json(successResponse("Organization deleted successfully", { deleted }));
	}
}
