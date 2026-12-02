import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import "dotenv/config";

async function main() {
    const connectionString = process.env.USER_DB_URL ?? process.env.DATABASE_URL;
    if (!connectionString) throw new Error("USER_DB_URL or DATABASE_URL is required");
    const pool = new Pool({ connectionString });
    try {
        await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
        console.log("Database migrations applied");
    } finally {
        await pool.end();
    }
}
main().catch((error) => {
    console.error("Database migration failed:", error.message);
    process.exitCode = 1;
});
