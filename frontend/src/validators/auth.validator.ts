import { z } from "zod";

const email = z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .pipe(z.email("Enter a valid email address."));

export const loginSchema = z.object({
    email,
    password: z
        .string()
        .refine((value) => value.trim().length > 0, "Enter your password."),
});

export const signupSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(3, "Enter at least 3 characters.")
            .max(20, "Use no more than 20 characters."),
        email,
        password: z
            .string()
            .min(8, "Use at least 8 characters.")
            .max(64, "Use no more than 64 characters.")
            .regex(/[A-Z]/, "Include an uppercase letter.")
            .regex(/[a-z]/, "Include a lowercase letter.")
            .regex(/[0-9]/, "Include a number."),
        confirmPassword: z.string().min(1, "Confirm your password."),
    })
    .refine(
        ({ password, confirmPassword }) =>
            !confirmPassword || password === confirmPassword,
        {
            path: ["confirmPassword"],
            message: "Passwords do not match.",
        },
    );

export type AuthValues =
    z.infer<typeof loginSchema> | z.infer<typeof signupSchema>;
