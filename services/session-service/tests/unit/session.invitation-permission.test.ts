import { beforeEach, describe, expect, it } from "vitest";
import { StatusCode } from "../../src/utils/StatusEnum";
import {
    ownerId,
    participantId,
    sessionId,
    sessionRow,
    setupSessionService,
} from "./session.fixtures";

describe("SessionService - Invitation permission", () => {
    let context: ReturnType<typeof setupSessionService>;

    beforeEach(() => {
        context = setupSessionService();
        context.sessionRepo.findById.mockResolvedValue(sessionRow);
    });

    it("allows the session creator without a participant lookup", async () => {
        await expect(
            context.service.assertCanInvite(sessionId, ownerId),
        ).resolves.toBeUndefined();
        expect(context.participantRepo.findRole).not.toHaveBeenCalled();
    });

    it.each(["OWNER", "INTERVIEWER"] as const)(
        "allows a participant with role %s in the session",
        async (role) => {
            context.participantRepo.findRole.mockResolvedValue(role);
            await expect(
                context.service.assertCanInvite(sessionId, participantId),
            ).resolves.toBeUndefined();
            expect(context.participantRepo.findRole).toHaveBeenCalledWith(
                sessionId,
                participantId,
            );
        },
    );

    it.each(["COLLABORATOR", "CANDIDATE", "OBSERVER", null] as const)(
        "rejects role %s",
        async (role) => {
            context.participantRepo.findRole.mockResolvedValue(role);
            await expect(
                context.service.assertCanInvite(sessionId, participantId),
            ).rejects.toMatchObject({ statusCode: StatusCode.Forbidden });
        },
    );

    it("returns not found for a missing session", async () => {
        context.sessionRepo.findById.mockResolvedValue(null);
        await expect(
            context.service.assertCanInvite(sessionId, ownerId),
        ).rejects.toMatchObject({ statusCode: StatusCode.NotFound });
    });
});
