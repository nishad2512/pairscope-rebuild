import type { ApiResponse } from "@/models/response.model";
import { RequestHandler } from "express";
import { ZodObject } from "zod";
import { StatusCode } from "@/utils/StatusEnum";

const validate = (schema: ZodObject): RequestHandler => {
	return (req, res, next) => {
		const result = schema.safeParse(req.body);

		if (!result.success) {
			res.status(StatusCode.BadRequest).json({
				success: false,
				message: "Validation failed",
				error: result.error.issues,
			} satisfies ApiResponse);
			return;
		}

		req.body = result.data ?? req.body;
		next();
	};
};

export default validate;
