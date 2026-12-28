import { withTransaction } from "@/database/transaction-manager";
import { IAuthUser, IUserService } from "@/interfaces/auth.interface";
import { IIdempotencyRepository } from "@/interfaces/idempotency.inteface";
import {
    IInvitationRepository,
    IInvitationService,
    IOutboxInvitePayload,
} from "@/interfaces/invitation.interface";
import { IOutboxRepository, Outbox } from "@/interfaces/outbox.interface";
import { IParticipantRepository } from "@/interfaces/participant.interface";
import { ISessionService } from "@/interfaces/session.interface";
import { toInvitationResponse } from "@/mappers/invitation.mapper";
import type { CreatedInvitationResponse } from "@/mappers/invitation.mapper";
import {
    ParticipantResponse,
    toParticipantResponse,
} from "@/mappers/participant.mapper";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import {
    CreateInvitationDTO,
    JoinInvitationDTO,
} from "@/validators/invitation.validator";
import { createHash, randomBytes } from "node:crypto";
import { inject, injectable } from "tsyringe";

function hashToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
}

function guestActorId(tokenHash: string) {
    const hex = createHash("sha256")
        .update(`guest:${tokenHash}`)
        .digest("hex")
        .slice(0, 32);
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function isDuplicateParticipantError(
    error: unknown,
): error is { code: string; constraint: string } {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "23505" &&
        "constraint" in error &&
        error.constraint === "unique_session_participant"
    );
}

@injectable()
export class InvitationService implements IInvitationService {
    constructor(
        @inject("IInvitationRepository")
        private readonly repo: IInvitationRepository,
        @inject("ISessionService")
        private readonly sessionServ: ISessionService,
        @inject("IUserService") private readonly userServ: IUserService,
        @inject("IIdempotencyRepository")
        private readonly idemRepo: IIdempotencyRepository,
        @inject("IOutboxRepository")
        private readonly eventRepo: IOutboxRepository,
        @inject("IParticipantRepository")
        private readonly partRepo: IParticipantRepository,
    ) {}

    async create(
        dto: CreateInvitationDTO,
        userId: string,
        sessionId: string,
        key: string,
    ): Promise<{
        statusCode: number;
        data: { invitation: CreatedInvitationResponse };
    }> {
        await this.sessionServ.requireInterviewer(sessionId, userId);
        const operation = "CREATE_INVITATION";
        const requestHash = this.sessionServ.hashRequestPayload(dto);

        return await withTransaction(async (tx) => {
            const existing = await this.idemRepo.findByKey(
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
                throw new AppError(
                    StatusCode.Conflict,
                    "Invitation was already created; its token is only returned in the initial response",
                );
            }
            const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

            const keyRecord = await this.idemRepo.create(
                {
                    key,
                    expiresAt,
                    operation,
                    requestHash,
                    userId,
                },
                tx,
            );

            let user: IAuthUser | null = null;
            if (dto?.email) {
                user = await this.userServ.getUserData(dto.email);
            }

            const token = randomBytes(32).toString("hex");
            const tokenHash = hashToken(token);
            const invitation = await this.repo.create(
                {
                    sessionId,
                    invitedBy: userId,
                    role: dto.role,
                    invitedEmail: dto.email,
                    invitedUserId: user?.id ?? null,
                    expiresAt,
                    tokenHash,
                },
                tx,
            );

            let event: Outbox | null = null;
            if (dto?.email) {
                const eventType = "INVITATION_CREATED";
                const payload: IOutboxInvitePayload = {
                    invitationId: invitation.id,
                    sessionId,
                    invitedBy: userId,
                    invitee: {
                        email: dto?.email,
                        userId: user?.id,
                    },
                    role: dto.role,
                    expiresAt,
                };

                event = await this.eventRepo.create(
                    {
                        eventType,
                        aggregateType: "SESSION_INVITATION",
                        aggregateId: invitation.id,
                        payload,
                    },
                    tx,
                );
            }

            const invitationResponse = toInvitationResponse(invitation);
            await this.idemRepo.update(
                keyRecord.id,
                {
                    statusCode: StatusCode.Created,
                    responseBody: { invitation: invitationResponse },
                },
                tx,
            );

            return {
                statusCode: StatusCode.Created,
                data: {
                    invitation: {
                        ...invitationResponse,
                        token,
                    },
                    email: event?.status ?? null,
                },
            };
        });
    }

    async join(
        dto: JoinInvitationDTO,
        token: string,
        key: string,
        userId?: string,
    ): Promise<{
        statusCode: number;
        data: { invitation: string | null; participant: ParticipantResponse };
    }> {
        const operation = "JOIN_INVITATION";
        const requestHash = this.sessionServ.hashRequestPayload(dto);
        const hash = hashToken(token);
        const actorId = userId ?? guestActorId(hash);

        try {
            return await withTransaction(async (tx) => {
                const existing = await this.idemRepo.findByKey(
                    key,
                    actorId,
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
                        invitation: string | null;
                        participant: ParticipantResponse;
                    };
                    return {
                        statusCode: existing.statusCode,
                        data: {
                            invitation: stored.invitation,
                            participant: toParticipantResponse(
                                stored.participant,
                            ),
                        },
                    };
                }

                const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
                const keyRecord = await this.idemRepo.create(
                    {
                        key,
                        expiresAt,
                        operation,
                        requestHash,
                        userId: actorId,
                    },
                    tx,
                );

                const tokenData = await this.repo.findByHash(hash);
                if (!tokenData) {
                    throw new AppError(
                        StatusCode.BadRequest,
                        "Invalid invitation token",
                    );
                }
                if (tokenData.status !== "PENDING") {
                    throw new AppError(
                        StatusCode.Conflict,
                        "Invitation has already been used or revoked",
                    );
                }
                if (tokenData.expiresAt < new Date()) {
                    throw new AppError(
                        StatusCode.BadRequest,
                        "Invitation has expired",
                    );
                }
                if (
                    tokenData.invitedUserId &&
                    tokenData.invitedUserId !== userId
                ) {
                    throw new AppError(
                        StatusCode.Forbidden,
                        "This invitation belongs to another account",
                    );
                }

                if (
                    userId &&
                    (await this.partRepo.hasParticipant(
                        tokenData.sessionId,
                        userId,
                    ))
                ) {
                    throw new AppError(
                        StatusCode.Conflict,
                        "You have already joined this session",
                    );
                }

                const participant = await this.partRepo.create(
                    {
                        displayName: dto.displayName,
                        role: tokenData.role,
                        sessionId: tokenData.sessionId,
                        invitationId: tokenData.id,
                        userId: userId ?? null,
                        joinedAt: new Date(),
                    },
                    tx,
                );
                const invitation = await this.repo.update(
                    tokenData.id,
                    {
                        status: "ACCEPTED",
                        acceptedAt: new Date(),
                    },
                    tx,
                );

                await this.idemRepo.update(
                    keyRecord.id,
                    {
                        statusCode: StatusCode.Created,
                        responseBody: {
                            invitation: invitation?.status ?? null,
                            participant,
                        },
                    },
                    tx,
                );

                return {
                    statusCode: StatusCode.Created,
                    data: {
                        invitation: invitation?.status ?? null,
                        participant: toParticipantResponse(participant),
                    },
                };
            });
        } catch (error) {
            if (isDuplicateParticipantError(error)) {
                throw new AppError(
                    StatusCode.Conflict,
                    "You have already joined this session",
                );
            }
            throw error;
        }
    }
}
