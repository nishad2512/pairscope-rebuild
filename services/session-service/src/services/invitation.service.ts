import { createHash, randomBytes } from "node:crypto";
import { inject, injectable } from "tsyringe";
import type {
    IInvitationRepository,
    InvitationInsert,
} from "@/interfaces/invitation.interface";
import type { ISessionService } from "@/interfaces/session.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

interface IssueInvitation {
    sessionId: string;
    invitedBy: string;
    role: Exclude<InvitationInsert["role"], "OWNER">;
    expiresAt: Date;
}

@injectable()
export class InvitationService {
    constructor(
        @inject("ISessionService")
        private readonly sessionService: ISessionService,
        @inject("IInvitationRepository")
        private readonly repository: IInvitationRepository,
    ) {}

    async issue(input: IssueInvitation) {
        await this.sessionService.assertCanInvite(
            input.sessionId,
            input.invitedBy,
        );
        if (!(input.expiresAt.getTime() > Date.now())) {
            throw new AppError(
                StatusCode.BadRequest,
                "Invitation expiry must be in the future",
            );
        }

        const token = randomBytes(32).toString("base64url");
        const tokenHash = createHash("sha256").update(token).digest("hex");
        const invitation = await this.repository.create({
            sessionId: input.sessionId,
            invitedBy: input.invitedBy,
            role: input.role,
            expiresAt: input.expiresAt,
            tokenHash,
        });

        return {
            id: invitation.id,
            sessionId: invitation.sessionId,
            expiresAt: invitation.expiresAt.toISOString(),
            token,
        };
    }
}
