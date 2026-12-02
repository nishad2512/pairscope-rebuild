import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
export const tokenBlacklist = pgTable(
    "token_blacklist",
    {
        tokenHash: text("token_hash").primaryKey(),
        expiresAt: timestamp("expires_at").notNull(),
    },
    (table) => [index("token_blacklist_expiry_idx").on(table.expiresAt)],
);
