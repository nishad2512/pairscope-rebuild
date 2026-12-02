#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

read -rp "Name: " ADMIN_NAME
read -rp "Email: " ADMIN_EMAIL
read -rsp "Password: " ADMIN_PASSWORD
printf '\n'
read -rsp "Confirm password: " ADMIN_CONFIRM_PASSWORD
printf '\n'
export ADMIN_NAME ADMIN_EMAIL ADMIN_PASSWORD ADMIN_CONFIRM_PASSWORD

doppler run -- docker compose run --rm \
    -e ADMIN_NAME -e ADMIN_EMAIL -e ADMIN_PASSWORD -e ADMIN_CONFIRM_PASSWORD \
    user-service node -e '
require("reflect-metadata");
require("./dist/utils/container");
const { container } = require("tsyringe");
const { ZodError } = require("zod");
const { db } = require("./dist/config/db");
const { signupSchema } = require("./dist/validators/auth.validator");
const AppError = require("./dist/utils/AppError").default;

async function createAdmin() {
    try {
        const dto = signupSchema.parse({
            name: process.env.ADMIN_NAME,
            email: process.env.ADMIN_EMAIL,
            password: process.env.ADMIN_PASSWORD,
            confirmPassword: process.env.ADMIN_CONFIRM_PASSWORD,
        });
        const admin = await container.resolve("IAdminService").create(dto);
        console.log(`Admin created: ${admin.email}`);
    } catch (error) {
        if (error instanceof ZodError) {
            for (const issue of error.issues) console.error(issue.message);
        } else if (error instanceof AppError) {
            console.error(error.message);
        } else if ((error.cause?.code ?? error.code) === "23505") {
            console.error("The user already exists");
        } else {
            console.error(
                "Admin creation failed. Check the database connection.",
            );
        }
        process.exitCode = 1;
    } finally {
        await db.$client.end();
    }
}

createAdmin();
'
