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
import {
    IInvitationController,
    IInvitationRepository,
    IInvitationService,
} from "@/interfaces/invitation.interface";
import { InvitationRepository } from "@/repositories/invitation.repository";
import { InvitationService } from "@/services/invitation.service";
import { InvitationController } from "@/controllers/invitation.controller";
import { IUserService } from "@/interfaces/auth.interface";
import { UserService } from "@/services/user.grpc.service";
import { IOutboxRepository } from "@/interfaces/outbox.interface";
import { OutboxRepository } from "@/repositories/outbox.repository";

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
container.registerSingleton<IInvitationService>(
    "IInvitationService",
    InvitationService,
);
container.registerSingleton<IInvitationController>(
    "IInvitationController",
    InvitationController,
);

container.registerSingleton<IUserService>("IUserService", UserService);
container.registerSingleton<IOutboxRepository>(
    "IOutboxRepository",
    OutboxRepository,
);
