import { createHmac, timingSafeEqual } from "node:crypto";
import { RequestHandler } from "express";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import { gatewayUserSchema } from "@/validators/auth.validator";

export const getUser: RequestHandler = (req, _res, next) => {
    const payload = req.headers["x-user-payload"];
    const timestamp = req.headers["x-gateway-timestamp"];
    const signature = req.headers["x-gateway-signature"];
    if (
        typeof payload !== "string" ||
        typeof timestamp !== "string" ||
        typeof signature !== "string" ||
        !/^\d+$/.test(timestamp) ||
        Math.abs(Date.now() - Number(timestamp)) > 30000
    ) {
        throw new AppError(
            StatusCode.Unauthorized,
            "Authenticated gateway request required",
        );
    }
    const expected = createHmac("sha256", process.env.ACCESS_SECRET!)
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
    req.user = gatewayUserSchema.parse(JSON.parse(payload));
    next();
};

export const optionalUser: RequestHandler = (req, _res, next) => {
    const payload = req.headers["x-user-payload"];
    const timestamp = req.headers["x-gateway-timestamp"];
    const signature = req.headers["x-gateway-signature"];
    if (!payload || typeof payload !== "string") {
        return next();
    }
    if (
        typeof timestamp !== "string" ||
        typeof signature !== "string" ||
        !/^\d+$/.test(timestamp) ||
        Math.abs(Date.now() - Number(timestamp)) > 30000
    ) {
        throw new AppError(
            StatusCode.Unauthorized,
            "Authenticated gateway request required",
        );
    }
    const expected = createHmac("sha256", process.env.ACCESS_SECRET!)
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
    req.user = gatewayUserSchema.parse(JSON.parse(payload));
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
