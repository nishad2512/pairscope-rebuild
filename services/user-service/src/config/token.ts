import "dotenv/config";
import { z } from "zod";

const maxAge = z.coerce.number().int().positive();

const tokenConfigSchema = z.object({
	ACCESS_TOKEN_MAX_AGE: maxAge.default(900),
	REFRESH_TOKEN_MAX_AGE: maxAge.default(30 * 24 * 60 * 60),
	GUEST_TOKEN_MAX_AGE: maxAge.default(900),
});

const config = tokenConfigSchema.safeParse({
	ACCESS_TOKEN_MAX_AGE: process.env.ACCESS_TOKEN_MAX_AGE || undefined,
	REFRESH_TOKEN_MAX_AGE: process.env.REFRESH_TOKEN_MAX_AGE || undefined,
	GUEST_TOKEN_MAX_AGE: process.env.GUEST_TOKEN_MAX_AGE || undefined,
});

if (!config.success) {
	const fields = config.error.issues.map((issue) => issue.path.join("."));
	throw new Error(`Invalid token max age configuration: ${fields.join(", ")}`);
}

export const tokenConfig = config.data;
