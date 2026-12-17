import "reflect-metadata";
import type { ISessionInvitePublisher } from "@/interfaces/invitation.interface";
import type {
	IInvitationController,
	IInvitationService,
} from "@/interfaces/invitation.interface";
import type {
	IOrganizationClient,
	IUserClient,
} from "@/interfaces/client.interface";
import { InvitationController } from "@/controllers/invitation.controller";
import { OrganizationClient } from "@/clients/organization.client";
import { sessionTokens } from "@/utils/injection-tokens";
import { SessionInvitePublisher } from "@/clients/session-invite.publisher";
import { UserClient } from "@/clients/user.client";
import { container } from "tsyringe";
import { SessionController } from "@/controllers/session.controller";
import type { ISessionController } from "@/interfaces/session.interface";
import { SessionService } from "@/services/session.service";
import type { ISessionService } from "@/interfaces/session.interface";
import { SessionRepository } from "@/repositories/session.repository";
import type { ISessionRepository } from "@/interfaces/session.interface";
import { ParticipantRepository } from "@/repositories/participant.repository";
import type { IParticipantRepository } from "@/interfaces/participant.interface";
import { IdempotencyRepository } from "@/repositories/idempotency.repository";
import type { IIdempotencyRepository } from "@/interfaces/idempotency.inteface";

import type { IInvitationRepository } from "@/interfaces/invitation.interface";
import { InvitationRepository } from "@/repositories/invitation.repository";
import { InvitationService } from "@/services/invitation.service";

container.registerSingleton<IIdempotencyRepository>(
	sessionTokens.idempotencyRepository,
	IdempotencyRepository,
);
container.registerSingleton<IParticipantRepository>(
	sessionTokens.participantRepository,
	ParticipantRepository,
);
container.registerSingleton<ISessionRepository>(
	sessionTokens.sessionRepository,
	SessionRepository,
);
container.registerSingleton<ISessionService>(
	sessionTokens.sessionService,
	SessionService,
);
container.registerSingleton<ISessionController>(
	sessionTokens.sessionController,
	SessionController,
);

container.registerSingleton<IInvitationRepository>(
	sessionTokens.invitationRepository,
	InvitationRepository,
);
container.registerSingleton<IInvitationService>(
	sessionTokens.invitationService,
	InvitationService,
);

container.registerSingleton<IUserClient>(sessionTokens.userClient, UserClient);
container.registerSingleton<ISessionInvitePublisher>(
	sessionTokens.sessionInvitePublisher,
	SessionInvitePublisher,
);

container.registerSingleton<IInvitationController>(
	sessionTokens.invitationController,
	InvitationController,
);
container.registerSingleton<IOrganizationClient>(
	sessionTokens.organizationClient,
	OrganizationClient,
);
