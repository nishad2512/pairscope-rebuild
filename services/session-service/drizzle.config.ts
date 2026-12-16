import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
    out: "./drizzle",
    schema: "./src/database/models/*.model.ts",
    dialect: "postgresql",
});
