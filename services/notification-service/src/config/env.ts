import "dotenv/config";
import { configSchema } from "@/validators/config.validator";

export function readConfig() {
	const result = configSchema.safeParse(process.env);
	if (!result.success) {
		const fields = result.error.issues.map((issue) => issue.path.join("."));
		throw new Error(
			`Invalid notification configuration (${fields.join(", ")})`,
		);
	}
	return result.data;
}

export type NotificationConfig = ReturnType<typeof readConfig>;
