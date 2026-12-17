import { z } from "zod";

const unsetBlank = (value: unknown) => (value === "" ? undefined : value);

export const configSchema = z
	.object({
		RABBITMQ_URL: z.url({ protocol: /^amqps?$/ }),
		SMTP_HOST: z.string().trim().min(1),
		SMTP_PORT: z.preprocess(
			unsetBlank,
			z.coerce.number().int().min(1).max(65535).default(587),
		),
		SMTP_REQUIRE_TLS: z.preprocess(
			unsetBlank,
			z.enum(["true", "false"]).default("true"),
		),
		SMTP_USER: z.preprocess(unsetBlank, z.string().min(1).optional()),
		SMTP_PASS: z.preprocess(unsetBlank, z.string().min(1).optional()),
		SMTP_FROM: z.email(),
	})
	.refine((env) => Boolean(env.SMTP_USER) === Boolean(env.SMTP_PASS), {
		path: ["SMTP_PASS"],
		message: "SMTP_USER and SMTP_PASS must be supplied together",
	});
