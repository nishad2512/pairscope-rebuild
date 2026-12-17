import { SessionInvitePublisher } from "@/clients/session-invite.publisher";
import { UserClient } from "@/clients/user.client";
import "reflect-metadata";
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
	"IIdempotencyRepository",
	IdempotencyRepository,
);
container.registerSingleton<IParticipantRepository>(
	"IParticipantRepository",
	ParticipantRepository,
);
container.registerSingleton<ISessionRepository>(
	"ISessionRepository",
	SessionRepository,
);
container.registerSingleton<ISessionService>("ISessionService", SessionService);
container.registerSingleton<ISessionController>(
	"ISessionController",
	SessionController,
);

container.registerSingleton<IInvitationRepository>(
	"IInvitationRepository",
	InvitationRepository,
);
container.registerSingleton(InvitationService);

container.registerSingleton(UserClient);
container.registerSingleton(SessionInvitePublisher);
