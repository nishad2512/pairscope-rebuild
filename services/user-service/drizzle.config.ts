import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
    out: './drizzle',
    schema: './src/models/*',
    dialect: 'postgresql',
    dbCredentials: {
        url: (process.env.USER_DB_URL ?? process.env.DATABASE_URL)!,
    }
});