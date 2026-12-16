import { inject, injectable } from "tsyringe";
import { withTransaction } from "@/database/transaction-manager";
import { IIdempotencyRepository } from "@/interfaces/idempotency.inteface";
import {
    IParticipantRepository,
    Participant,
} from "@/interfaces/participant.interface";
import {
    ISessionRepository,
    ISessionService,
    Session,
} from "@/interfaces/session.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import {
    CreateSessionDTO,
    UpdateSessionDTO,
} from "@/validators/session.validator";
import { createHash } from "node:crypto";

@injectable()
export class SessionService implements ISessionService {
    constructor(
        @inject("ISessionRepository") private readonly sessionRepo: ISessionRepository,
        @inject("IIdempotencyRepository") private readonly idempotencyRepo: IIdempotencyRepository,
        @inject("IParticipantRepository") private readonly participantRepo: IParticipantRepository,
    ) {}

    protected hashRequestPayload(payload: unknown): string {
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
        data: { session: Session; participant: Participant };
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
                return {
                    statusCode: existing.statusCode,
                    data: existing.responseBody as {
                        session: Session;
                        participant: Participant;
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
                    session,
                    participant,
                },
            };
        });
    }

    async findById(id: string): Promise<Session> {
        const session = await this.sessionRepo.findById(id);
        if (!session) {
            throw new AppError(
                StatusCode.BadRequest,
                "Invalid session credentials",
            );
        }

        return session;
    }

    async findByUser(userId: string): Promise<Session[]> {
        return await this.sessionRepo.getSessionByUser(userId);
    }

    async update(id: string, dto: UpdateSessionDTO): Promise<Session> {
        const session = await this.sessionRepo.update(id, dto);
        if (!session) {
            throw new AppError(
                StatusCode.BadRequest,
                "Invalid session credentials",
            );
        }

        return session;
    }

    async delete(id: string): Promise<boolean> {
        return await this.sessionRepo.delete(id);
    }
}
