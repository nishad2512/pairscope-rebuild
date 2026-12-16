import { z } from "zod";

const organizationFields = z.object({
	name: z.string().trim().min(3).max(100),
	slug: z
		.string()
		.trim()
		.min(3)
		.max(100)
		.regex(
			/^[a-z0-9]+(?:-[a-z0-9]+)*$/,
			"Use lowercase letters, numbers, and hyphens",
		),
});

export const createOrgSchema = organizationFields.strict();
export const updateOrgSchema = organizationFields
	.partial()
	.strict()
	.refine(
		({ name, slug }) => name !== undefined || slug !== undefined,
		"At least one field must be provided for update",
	);
export const orgParamsSchema = z.object({
	orgId: z.uuid("Invalid organization ID"),
});

export type CreateOrgDTO = z.infer<typeof createOrgSchema>;
export type UpdateOrgDTO = z.infer<typeof updateOrgSchema>;
