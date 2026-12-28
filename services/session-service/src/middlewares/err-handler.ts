import { errorResponse } from "@/mappers/response.mapper";
import { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import AppError from "../utils/AppError";
import { StatusCode } from "../utils/StatusEnum";

const errHandler: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) return next(error);
    const failure =
        error && typeof error === "object"
            ? (error as { name?: string; code?: string; type?: string })
            : {};
    let status = StatusCode.InternalServerError;
    let message = "Internal server error";

    if (error instanceof AppError) {
        status = error.statusCode;
        message = error.message;
    } else if (error instanceof ZodError) {
        status = StatusCode.BadRequest;
        message = "Invalid request data";
    } else if (failure.type === "entity.parse.failed") {
        status = StatusCode.BadRequest;
        message = "Invalid JSON body";
    } else if (failure.type === "entity.too.large") {
        status = StatusCode.PayloadTooLarge;
        message = "Request body is too large";
    } else if (failure.code === "23505") {
        status = StatusCode.Conflict;
        message = "This record already exists";
    } else if (
        ["TokenExpiredError", "JsonWebTokenError", "NotBeforeError"].includes(
            failure.name || "",
        )
    ) {
        status = StatusCode.Unauthorized;
        message = "Invalid or expired token";
    }
    if (status >= StatusCode.InternalServerError) {
        console.error("Service request failed", failure.name || "UnknownError");
        console.error(error);
    }
    return res
        .status(status)
        .json(
            errorResponse(
                message,
                error instanceof ZodError ? error.issues : null,
            ),
        );
};

export default errHandler;
