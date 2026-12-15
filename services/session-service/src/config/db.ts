import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/database/models";

const databaseUrl = process.env.SESSION_DB_URL;
if (!databaseUrl) throw new Error("SESSION_DB_URL is required");
new URL(databaseUrl);

const pool = new Pool({
    connectionString: databaseUrl,
});

export const db = drizzle(pool, { schema });
