import {
    toParticipantResponse,
    type ParticipantResponse,
} from "@/mappers/participant.mapper";
import {
    toSessionResponse,
    type SessionResponse,
} from "@/mappers/session.mapper";
import { inject, injectable } from "tsyringe";
import { withTransaction } from "@/database/transaction-manager";
import { IIdempotencyRepository } from "@/interfaces/idempotency.inteface";
import { IParticipantRepository } from "@/interfaces/participant.interface";
import {
    ISessionRepository,
    ISessionService,
} from "@/interfaces/session.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import {
    CreateSessionDTO,
    UpdateSessionDTO,
} from "@/validators/session.validator";
import { createHash } from "node:crypto";
import {
    InvitationResponse,
    toInvitationResponse,
} from "@/mappers/invitation.mapper";
import { IInvitationRepository } from "@/interfaces/invitation.interface";

@injectable()
export class SessionService implements ISessionService {
    constructor(
        @inject("ISessionRepository")
        private readonly sessionRepo: ISessionRepository,
        @inject("IIdempotencyRepository")
        private readonly idempotencyRepo: IIdempotencyRepository,
        @inject("IParticipantRepository")
        private readonly participantRepo: IParticipantRepository,
        @inject("IInvitationRepository") private readonly inviteRepo: IInvitationRepository
    ) {}

    public hashRequestPayload(payload: unknown): string {
        const canonicalize = (value: unknown): unknown => {
            if (value instanceof Date) return value.toISOString();
            if (Array.isArray(value)) return value.map(canonicalize);
            if (value !== null && typeof value === "object") {
                return Object.keys(value)
                    .sort()
                    .reduce<Record<string, unknown>>((acc, key) => {
                        const val = (value as Record<string, unknown>)[key];
                        if (val !== undefined) {
                            acc[key] = canonicalize(val);
                        }
                        return acc;
                    }, {});
            }
            return value;
        };

        const normalized = JSON.stringify(canonicalize(payload));
        return createHash("sha256").update(normalized).digest("hex");
    }

    async create(
        dto: CreateSessionDTO,
        userId: string,
        key: string,
    ): Promise<{
        statusCode: number;
        data: { session: SessionResponse; participant: ParticipantResponse };
    }> {
        const operation = "CREATE_SESSION";
        const requestHash = this.hashRequestPayload(dto);
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

        return await withTransaction(async (tx) => {
            const existing = await this.idempotencyRepo.findByKey(
                key,
                userId,
                operation,
            );

            if (existing) {
                if (existing.requestHash !== requestHash) {
                    throw new AppError(
                        StatusCode.BadRequest,
                        "Idempotency key cannot be reused with a different request payload",
                    );
                }
                if (
                    existing.statusCode === null ||
                    existing.responseBody === null
                ) {
                    throw new AppError(
                        StatusCode.Conflict,
                        "A request with this idempotency key is already in progress",
                    );
                }
                const stored = existing.responseBody as {
                    session: SessionResponse;
                    participant: ParticipantResponse;
                };
                return {
                    statusCode: existing.statusCode,
                    data: {
                        session: toSessionResponse(stored.session),
                        participant: toParticipantResponse(stored.participant),
                    },
                };
            }

            const keyRecord = await this.idempotencyRepo.create(
                {
                    key: key,
                    userId,
                    operation,
                    requestHash,
                    expiresAt,
                },
                tx,
            );

            const scheduledAt = dto.scheduledAt ?? null;
            const status = scheduledAt ? "SCHEDULED" : "LIVE";
            const startedAt = status === "LIVE" ? new Date() : null;

            const session = await this.sessionRepo.create(
                {
                    title: dto.title,
                    description: dto.description ?? null,
                    creatorId: userId,
                    orgId: dto.orgId ?? null,
                    sessionType: dto.sessionType,
                    language: dto.language,
                    questionId: dto.questionId ?? null,
                    scheduledAt,
                    startedAt,
                    status,
                    expiresAt: dto.expiresAt ?? null,
                },
                tx,
            );

            const participant = await this.participantRepo.create(
                {
                    sessionId: session.id!,
                    userId,
                    displayName: "creator",
                    role: "OWNER",
                },
                tx,
            );

            await this.idempotencyRepo.update(
                keyRecord.id,
                {
                    statusCode: StatusCode.Created,
                    responseBody: { session, participant },
                },
                tx,
            );

            return {
                statusCode: StatusCode.Created,
                data: {
                    session: toSessionResponse(session),
                    participant: toParticipantResponse(participant),
                },
            };
        });
    }

    private async getSession(id: string) {
        const session = await this.sessionRepo.findById(id);
        if (!session)
            throw new AppError(StatusCode.NotFound, "Session not found");
        return session;
    }

    private async requireOwner(id: string, userId: string): Promise<void> {
        const session = await this.getSession(id);
        if (session.creatorId !== userId) {
            throw new AppError(
                StatusCode.Forbidden,
                "Only the session owner can modify it",
            );
        }
    }

    public async requireInterviewer(id: string, userId: string): Promise<void> {
        const session = await this.getSession(id);
        if (session.creatorId === userId) return;

        const role = await this.participantRepo.findRole(id, userId);
        if (role !== "OWNER" && role !== "INTERVIEWER") {
            throw new AppError(
                StatusCode.Forbidden,
                "You have no access to this action",
            );
        }
    }

    async findById(
        id: string,
        userId: string,
    ): Promise<{
        session: SessionResponse;
        participants: ParticipantResponse[];
        invitations: InvitationResponse[];
    }> {
        const session = await this.getSession(id);
        if (
            session.creatorId !== userId &&
            !(await this.participantRepo.hasParticipant(id, userId))
        ) {
            throw new AppError(
                StatusCode.Forbidden,
                "You do not have access to this session",
            );
        }
        const participants = await this.participantRepo.findBySession(id);
        const invitations = await this.inviteRepo.findBySession(id);
        return {
            session: toSessionResponse(session),
            participants: participants.map(toParticipantResponse),
            invitations: invitations.map(toInvitationResponse),
        };
    }

    async findByUser(userId: string): Promise<SessionResponse[]> {
        return (await this.sessionRepo.getSessionByUser(userId)).map(
            toSessionResponse,
        );
    }

    async update(
        id: string,
        userId: string,
        dto: UpdateSessionDTO,
    ): Promise<SessionResponse> {
        await this.requireOwner(id, userId);
        const session = await this.sessionRepo.updateOwned(id, userId, dto);
        if (!session)
            throw new AppError(StatusCode.NotFound, "Session not found");
        return toSessionResponse(session);
    }

    async delete(id: string, userId: string): Promise<boolean> {
        await this.requireOwner(id, userId);
        const deleted = await this.sessionRepo.deleteOwned(id, userId);
        if (!deleted)
            throw new AppError(StatusCode.NotFound, "Session not found");
        return deleted;
    }
}
