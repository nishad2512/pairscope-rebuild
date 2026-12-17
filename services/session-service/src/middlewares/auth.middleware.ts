import { createHmac, timingSafeEqual } from "node:crypto";
import { Request, RequestHandler } from "express";
import AppError from "@/utils/AppError";
import { StatusCode } from "@/utils/StatusEnum";
import { gatewayUserSchema } from "@/validators/auth.validator";

export function getSignedGatewayPayload(req: Request): unknown {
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
	if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
		throw new AppError(StatusCode.Unauthorized, "Invalid gateway signature");
	}
	return JSON.parse(payload);
}

export const getUser: RequestHandler = (req, _res, next) => {
	req.user = gatewayUserSchema.parse(getSignedGatewayPayload(req));
	next();
};

export const getOptionalUser: RequestHandler = (req, _res, next) => {
	const {
		authorization,
		"x-user-payload": payload,
		"x-gateway-timestamp": timestamp,
		"x-gateway-signature": signature,
	} = req.headers;
	if (
		[authorization, payload, timestamp, signature].some(
			(header) => header !== undefined,
		)
	) {
		const user = gatewayUserSchema.safeParse(getSignedGatewayPayload(req));
		if (!user.success || user.data.exp * 1000 <= Date.now()) {
			throw new AppError(
				StatusCode.Unauthorized,
				"Invalid or expired account credentials",
			);
		}
		req.user = user.data;
	}
	next();
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
	if (req.user?.role !== "admin") {
		throw new AppError(StatusCode.Forbidden, "Administrator access required");
	}
	next();
};
