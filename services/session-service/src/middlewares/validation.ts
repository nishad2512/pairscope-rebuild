import { errorResponse } from "@/mappers/response.mapper";
import { RequestHandler } from "express";
import { ZodObject } from "zod";
import { StatusCode } from "@/utils/StatusEnum";

const validate = (schema: ZodObject): RequestHandler => {
    return (req, res, next) => {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            res.status(StatusCode.BadRequest).json(
                errorResponse("Validation failed", result.error.issues),
            );
            return;
        }

        req.body = result.data ?? req.body;
        next();
    };
};

export default validate;
