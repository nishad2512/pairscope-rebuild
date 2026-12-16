import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "@/config/db";

async function main() {
    try {
        await migrate(db, { migrationsFolder: "./drizzle" });
        console.log("Session migrations applied");
    } finally {
        await db.$client.end();
    }
}

main().catch((error: unknown) => {
    console.error("Session migration failed:", error);
    process.exitCode = 1;
});
