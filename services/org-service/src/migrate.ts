import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "@/config/db";

async function main() {
    try {
        await migrate(db, { migrationsFolder: "./drizzle" });
        console.log("Organization migrations applied");
    } finally {
        await db.$client.end();
    }
}

main().catch(() => {
    console.error("Organization migration failed");
    process.exitCode = 1;
});
