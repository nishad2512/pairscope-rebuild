#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

doppler run -- docker compose run --rm user-service node -e '
require("reflect-metadata");
require("./dist/utils/container");
const { createInterface } = require("node:readline/promises");
const { Writable } = require("node:stream");
const { container } = require("tsyringe");
const { ZodError } = require("zod");
const { db } = require("./dist/config/db");
const { signupSchema } = require("./dist/validators/auth.validator");
const AppError = require("./dist/utils/AppError").default;

async function main() {
    let hidden = false;
    const output = new Writable({
        write(chunk, _encoding, callback) {
            if (!hidden) process.stdout.write(chunk);
            callback();
        },
    });
    const prompt = createInterface({
        input: process.stdin,
        output,
        terminal: !!process.stdin.isTTY,
    });
    async function ask(label, secret = false) {
        if (!process.stdin.isTTY)
            throw new Error("An interactive terminal is required");
        if (!secret) return prompt.question(label);
        process.stdout.write(label);
        hidden = true;
        try {
            return await prompt.question("");
        } finally {
            hidden = false;
            process.stdout.write("\n");
        }
    }
    try {
        const name = await ask("Name: ");
        const email = await ask("Email: ");
        const password = await ask("Password: ", true);
        const confirmPassword = await ask("Confirm password: ", true);
        const dto = signupSchema.parse({
            name,
            email,
            password,
            confirmPassword,
        });
        const user = await container.resolve("IAdminService").create(dto);
        console.log(`Admin created: ${user.email} (${user.id})`);
    } finally {
        prompt.close();
        await db.$client.end();
    }
}

main().catch((error) => {
    if (error instanceof ZodError) {
        for (const issue of error.issues)
            console.error(`${issue.path.join(".")}: ${issue.message}`);
    } else if (error instanceof AppError) {
        console.error(error.message);
    } else if ((error.cause?.code ?? error.code) === "23505") {
        console.error("The user already exists");
    } else {
        console.error(
            "Admin creation failed. Check the database connection and terminal.",
        );
    }
    process.exitCode = 1;
});
'
