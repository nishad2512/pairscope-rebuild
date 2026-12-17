import type { IOrganizationClient } from "@/interfaces/client.interface";
import { describe, expect, it } from "vitest";
import { mock } from "vitest-mock-extended";
import type { Request, Response } from "express";
import { SessionController } from "@/controllers/session.controller";
import type { AccessPayload } from "@/interfaces/base.interface";
import type { ISessionService } from "@/interfaces/session.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

function setup() {
    const orgId = "671096e9-eb18-4a64-836a-a502ec971241";
    const organizations = mock<IOrganizationClient>();
    const sessions = mock<ISessionService>();
    const user = mock<AccessPayload>();
    const request = mock<Request>({ params: { orgId }, user });
    const response = mock<Response>();
    response.status.mockReturnValue(response);

    const controller = new SessionController(sessions, organizations);
    return {
        orgId,
        organizations,
        sessions,
        user,
        response,
        list: () => controller.sessionsByOrganization(request, response),
    };
}

describe("SessionController - Organization listing", () => {
    it("checks membership and returns the organization-wide list", async () => {
        const { orgId, organizations, sessions, user, response, list } =
            setup();
        sessions.findByOrganization.mockResolvedValue([]);
        await list();
        expect(organizations.assertCanRead).toHaveBeenCalledWith(orgId, user);
        expect(sessions.findByOrganization).toHaveBeenCalledWith(orgId);
        expect(response.json).toHaveBeenCalledWith(
            expect.objectContaining({ success: true, data: [] }),
        );
    });

    it("never queries sessions for a denied caller", async () => {
        const { organizations, sessions, list } = setup();
        organizations.assertCanRead.mockRejectedValue(
            new AppError(StatusCode.Forbidden, "Forbidden"),
        );
        await expect(list()).rejects.toMatchObject({
            statusCode: StatusCode.Forbidden,
        });
        expect(sessions.findByOrganization).not.toHaveBeenCalled();
    });
});
