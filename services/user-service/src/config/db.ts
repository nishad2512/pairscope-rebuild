import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';

const databaseUrl = process.env.USER_DB_URL ?? process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('USER_DB_URL or DATABASE_URL is required');
new URL(databaseUrl);
export const db = drizzle(databaseUrl);
