import {
    pgTable,
    uuid,
    text,
    integer,
    jsonb,
    timestamp,
    uniqueIndex,
    index,
} from "drizzle-orm/pg-core";

export const idempotencyKeys = pgTable(
    "idempotency_key",
    {
        id: uuid().primaryKey().defaultRandom(),
        key: text("key").notNull(),
        userId: uuid("user_id").notNull(),
        requestHash: text("request_hash").notNull(),
        operation: text("operation").notNull(),
        statusCode: integer("status_code"),
        responseBody: jsonb("response_body"),
        expiresAt: timestamp("expires_at").notNull(),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("idempotency_user_key_idx").on(
            table.userId,
            table.operation,
            table.key,
        ),
        index("idempotency_expires_at_idx").on(table.expiresAt),
    ],
);
