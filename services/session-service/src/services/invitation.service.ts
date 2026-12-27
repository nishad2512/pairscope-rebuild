import { withTransaction } from "@/database/transaction-manager";
import { IAuthUser, IUserService } from "@/interfaces/auth.interface";
import { IIdempotencyRepository } from "@/interfaces/idempotency.inteface";
import {
    IInvitationRepository,
    IInvitationService,
    IOutboxInvitePayload,
} from "@/interfaces/invitation.interface";
import { IOutboxRepository, Outbox } from "@/interfaces/outbox.interface";
import { ISessionService } from "@/interfaces/session.interface";
import {
    InvitationResponse,
    toInvitationResponse,
} from "@/mappers/invitation.mapper";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import { CreateInvitationDTO } from "@/validators/invitation.validator";
import { createHash, randomBytes } from "node:crypto";
import { inject, injectable } from "tsyringe";

function hashToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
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
    ) {}

    async create(
        dto: CreateInvitationDTO,
        userId: string,
        sessionId: string,
        key: string,
    ): Promise<{
        statusCode: number;
        data: { invitation: InvitationResponse };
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
                const stored = existing.responseBody as {
                    invitation: InvitationResponse;
                };
                return {
                    statusCode: existing.statusCode,
                    data: {
                        invitation: toInvitationResponse(stored.invitation),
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

            await this.idemRepo.update(
                keyRecord.id,
                {
                    statusCode: StatusCode.Created,
                    responseBody: { invitation },
                },
                tx,
            );

            return {
                statusCode: StatusCode.Created,
                data: {
                    invitation: toInvitationResponse(invitation),
                    email: event?.status ?? null,
                },
            };
        });
    }
}
