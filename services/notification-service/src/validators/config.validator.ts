import { z } from "zod";

export const configSchema = z
	.object({
		RABBITMQ_URL: z.url({ protocol: /^amqps?$/ }),
		SMTP_HOST: z.string().trim().min(1),
		SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
		SMTP_REQUIRE_TLS: z.enum(["true", "false"]).default("true"),
		SMTP_USER: z.string().min(1).optional(),
		SMTP_PASS: z.string().min(1).optional(),
		SMTP_FROM: z.email(),
	})
	.refine((env) => Boolean(env.SMTP_USER) === Boolean(env.SMTP_PASS), {
		path: ["SMTP_PASS"],
		message: "SMTP_USER and SMTP_PASS must be supplied together",
	});
