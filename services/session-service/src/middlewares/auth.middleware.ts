import { createHmac, timingSafeEqual } from "node:crypto";
import { Request, RequestHandler } from "express";
import { AccessPayload } from "@/interfaces/base.interface";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import { gatewayUserSchema } from "@/validators/auth.validator";

const GATEWAY_REQUEST_TTL_MS = 30_000;
const SIGNATURE_HEX_REGEX = /^[0-9a-f]{64}$/i;
const GATEWAY_HEADERS = [
    "x-user-payload",
    "x-gateway-timestamp",
    "x-gateway-signature",
] as const;

const verifyGatewayUser = (req: Request): AccessPayload => {
    const payload = req.headers["x-user-payload"];
    const timestamp = req.headers["x-gateway-timestamp"];
    const signature = req.headers["x-gateway-signature"];

    if (
        typeof payload !== "string" ||
        payload.length === 0 ||
        typeof timestamp !== "string" ||
        typeof signature !== "string" ||
        !/^\d+$/.test(timestamp) ||
        Math.abs(Date.now() - Number(timestamp)) > GATEWAY_REQUEST_TTL_MS
    ) {
        throw new AppError(
            StatusCode.Unauthorized,
            "Authenticated gateway request required",
        );
    }

    if (!SIGNATURE_HEX_REGEX.test(signature)) {
        throw new AppError(
            StatusCode.Unauthorized,
            "Invalid gateway signature",
        );
    }

    const secret = process.env.ACCESS_SECRET;
    if (!secret) {
        throw new AppError(
            StatusCode.InternalServerError,
            "Server authentication secret is not configured",
        );
    }

    const expected = createHmac("sha256", secret)
        .update(
            `gateway-request\n${timestamp}\n${req.method}\n${req.originalUrl}\n${payload}`,
        )
        .digest();
    const actual = Buffer.from(signature, "hex");

    if (
        actual.length !== expected.length ||
        !timingSafeEqual(actual, expected)
    ) {
        throw new AppError(
            StatusCode.Unauthorized,
            "Invalid gateway signature",
        );
    }

    let rawPayload: unknown;
    try {
        rawPayload = JSON.parse(payload);
    } catch {
        throw new AppError(
            StatusCode.Unauthorized,
            "Invalid gateway user payload",
        );
    }

    const parsed = gatewayUserSchema.safeParse(rawPayload);
    if (!parsed.success) {
        throw new AppError(
            StatusCode.Unauthorized,
            "Invalid gateway user payload",
        );
    }

    if (parsed.data.exp * 1000 <= Date.now()) {
        throw new AppError(
            StatusCode.Unauthorized,
            "Gateway user token has expired",
        );
    }

    return parsed.data;
};

export const getUser: RequestHandler = (req, _res, next) => {
    req.user = verifyGatewayUser(req);
    next();
};

export const optionalUser: RequestHandler = (req, _res, next) => {
    const hasAnyGatewayHeader = GATEWAY_HEADERS.some(
        (header) => req.headers[header] !== undefined,
    );

    if (!hasAnyGatewayHeader) {
        return next();
    }

    req.user = verifyGatewayUser(req);
    next();
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
    if (req.user?.role !== "admin") {
        throw new AppError(
            StatusCode.Forbidden,
            "Administrator access required",
        );
    }
    next();
};
