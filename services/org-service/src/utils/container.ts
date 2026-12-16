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
import { orgTokens } from "@/utils/injection-tokens";

container.registerSingleton<IIdempotencyRepository>(
	orgTokens.idempotencyRepository,
	IdempotencyRepository,
);
container.registerSingleton<IMembershipRepository>(
	orgTokens.membershipRepository,
	MembershipRepository,
);
container.registerSingleton<IOrganizationRepository>(
	orgTokens.organizationRepository,
	OrganizationRepository,
);
container.registerSingleton<IOrganizationService>(
	orgTokens.organizationService,
	OrganizationService,
);
container.registerSingleton<IOrganizationController>(
	orgTokens.organizationController,
	OrganizationController,
);
