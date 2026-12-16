import "reflect-metadata";
import { container } from "tsyringe";
import { OrganizationController } from "@/controllers/organization.controller";
import type { IIdempotencyRepository } from "@/interfaces/idempotency.inteface";
import type { IMembershipRepository } from "@/interfaces/membership.interface";
import type {
	IOrganizationController,
	IOrganizationRepository,
	IOrganizationService,
} from "@/interfaces/organization.interface";
import { IdempotencyRepository } from "@/repositories/idempotency.repository";
import { MembershipRepository } from "@/repositories/membership.repository";
import { OrganizationRepository } from "@/repositories/organization.repository";
import { OrganizationService } from "@/services/organization.service";

container.registerSingleton<IIdempotencyRepository>(
	"IIdempotencyRepository",
	IdempotencyRepository,
);
container.registerSingleton<IMembershipRepository>(
	"IMembershipRepository",
	MembershipRepository,
);
container.registerSingleton<IOrganizationRepository>(
	"IOrganizationRepository",
	OrganizationRepository,
);
container.registerSingleton<IOrganizationService>(
	"IOrganizationService",
	OrganizationService,
);
container.registerSingleton<IOrganizationController>(
	"IOrganizationController",
	OrganizationController,
);
