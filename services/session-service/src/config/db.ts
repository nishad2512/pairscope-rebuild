import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";

const databaseUrl = process.env.SESSION_DB_URL;
if (!databaseUrl) throw new Error("SESSION_DB_URL is required");
new URL(databaseUrl);
export const db = drizzle(databaseUrl);
