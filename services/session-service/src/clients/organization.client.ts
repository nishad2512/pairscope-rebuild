import { createHmac } from "node:crypto";
import { z } from "zod";
import type { AccessPayload } from "@/interfaces/base.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";

const organizationResponse = z.object({
    success: z.literal(true),
    data: z.object({ id: z.uuid() }),
});

export interface IOrganizationClient {
    assertCanRead(orgId: string, user: AccessPayload): Promise<void>;
}

export class OrganizationClient implements IOrganizationClient {
    async assertCanRead(orgId: string, user: AccessPayload): Promise<void> {
        const secret = process.env.ACCESS_SECRET;
        if (!secret)
            throw new AppError(
                StatusCode.ServiceUnavailable,
                "Organization access check is unavailable",
            );

        const path = `/organizations/${orgId}`;
        const payload = JSON.stringify(user);
        const timestamp = Date.now().toString();
        const signature = createHmac("sha256", secret)
            .update(`gateway-request\n${timestamp}\nGET\n${path}\n${payload}`)
            .digest("hex");

        let response: Response;
        try {
            const url = new URL(
                path,
                process.env.ORG_SERVICE_URL ?? "http://org-service:3003",
            );
            response = await fetch(url, {
                signal: AbortSignal.timeout(3000),
                redirect: "error",
                headers: {
                    "x-user-payload": payload,
                    "x-gateway-timestamp": timestamp,
                    "x-gateway-signature": signature,
                },
            });
        } catch {
            throw new AppError(
                StatusCode.ServiceUnavailable,
                "Organization access check is unavailable",
            );
        }

        if (response.status === 403)
            throw new AppError(
                StatusCode.Forbidden,
                "Organization membership is required",
            );
        if (response.status === 404)
            throw new AppError(StatusCode.NotFound, "Organization not found");

        const result = organizationResponse.safeParse(
            await response.json().catch(() => null),
        );
        if (!response.ok || !result.success || result.data.data.id !== orgId) {
            throw new AppError(
                StatusCode.ServiceUnavailable,
                "Organization access check is unavailable",
            );
        }
    }
}
