import { IUserService } from "@/interfaces/auth.interface";
import {
    IInvitationRepository,
    IInvitationService,
} from "@/interfaces/invitation.interface";
import { ISessionService } from "@/interfaces/session.interface";
import {
    InvitationResponse,
    toInvitationResponse,
} from "@/mappers/invitation.mapper";
import { CreateInvitationDTO } from "@/validators/invitation.validator";
import { createHash, randomBytes } from "node:crypto";
import { inject } from "tsyringe";

function hashToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
}

export class InventoryService implements IInvitationService {
    constructor(
        @inject("IInvitationRepository")
        private readonly repo: IInvitationRepository,
        @inject("ISessionService")
        private readonly sessionServ: ISessionService,
        @inject("IUserService") private readonly userServ: IUserService,
    ) {}

    async create(
        dto: CreateInvitationDTO,
        userId: string,
        sessionId: string,
    ): Promise<InvitationResponse> {
        await this.sessionServ.requireInterviewer(sessionId, userId);

        let user;
        if (dto?.email) {
            user = await this.userServ.getUserData(dto.email);
        }

        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        const token = randomBytes(32).toString("hex");
        const tokenHash = hashToken(token);
        const result = await this.repo.create({
            sessionId,
            invitedBy: userId,
            role: dto.role,
            invitedEmail: dto.email,
            invitedUserId: user?.id ?? null,
            expiresAt,
            tokenHash,
        });

        return toInvitationResponse(result);
    }
}
