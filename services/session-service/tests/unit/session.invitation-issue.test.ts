import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { mock } from "vitest-mock-extended";
import type {
    IInvitationRepository,
    Invitation,
} from "../../src/interfaces/invitation.interface";
import type { ISessionService } from "../../src/interfaces/session.interface";
import { InvitationService } from "../../src/services/invitation.service";
import AppError from "../../src/utils/AppError";
import { StatusCode } from "../../src/utils/StatusEnum";

describe("InvitationService - Issue", () => {
    let context: ReturnType<typeof setup>;

    function setup() {
        const sessions = mock<ISessionService>();
        const repository = mock<IInvitationRepository>();
        const service = new InvitationService(sessions, repository);
        const input = {
            sessionId: "session-id",
            invitedBy: "interviewer-id",
            role: "CANDIDATE" as const,
            expiresAt: new Date(Date.now() + 60_000),
        };
        return { sessions, repository, service, input };
    }

    beforeEach(() => {
        context = setup();
    });

    it("issues an opaque token and stores only its hash", async () => {
        const { sessions, repository, service, input } = context;
        repository.create.mockResolvedValue(
            mock<Invitation>({
                id: "invite-id",
                sessionId: input.sessionId,
                expiresAt: input.expiresAt,
            }),
        );

        const result = await service.issue(input);

        expect(sessions.assertCanInvite).toHaveBeenCalledWith(
            input.sessionId,
            input.invitedBy,
        );
        expect(result).toMatchObject({
            id: "invite-id",
            sessionId: input.sessionId,
            expiresAt: input.expiresAt.toISOString(),
        });
        expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
        expect(repository.create).toHaveBeenCalledWith({
            ...input,
            tokenHash: createHash("sha256").update(result.token).digest("hex"),
        });
    });

    it("does not store an invitation for an unauthorized caller", async () => {
        const { sessions, repository, service, input } = context;
        sessions.assertCanInvite.mockRejectedValue(
            new AppError(StatusCode.Forbidden, "Forbidden"),
        );

        await expect(service.issue(input)).rejects.toMatchObject({
            statusCode: StatusCode.Forbidden,
        });
        expect(repository.create).not.toHaveBeenCalled();
    });

    it("does not store an invitation with a past expiry", async () => {
        const { repository, service, input } = context;

        await expect(
            service.issue({ ...input, expiresAt: new Date(0) }),
        ).rejects.toMatchObject({ statusCode: StatusCode.BadRequest });
        expect(repository.create).not.toHaveBeenCalled();
    });
});
