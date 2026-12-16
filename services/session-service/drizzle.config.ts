import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
    out: "./drizzle",
    schema: "./src/database/models/*.model.ts",
    dialect: "postgresql",
    dbCredentials: {
        url: process.env.SESSION_DB_URL
    }
});
