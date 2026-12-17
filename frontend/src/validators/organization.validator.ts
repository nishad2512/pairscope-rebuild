import { z } from "zod";

export const organizationSchema = z.object({
    name: z.string().trim().min(3, "Enter at least 3 characters.").max(100),
    slug: z
        .string()
        .trim()
        .min(3, "Enter at least 3 characters.")
        .max(100)
        .regex(
            /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
            "Use lowercase letters, numbers, and hyphens.",
        ),
});
