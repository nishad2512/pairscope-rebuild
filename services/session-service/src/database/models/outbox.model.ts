import {
    text,
    timestamp,
    pgEnum,
    jsonb,
    integer,
    uuid,
    pgTable,
} from "drizzle-orm/pg-core";

export const outboxStatusEnum = pgEnum("outbox_status", [
    "PENDING",
    "PROCESSING",
    "PUBLISHED",
    "DEAD",
]);

export const aggregateTypesEnum = pgEnum("aggregate_type", [
    "SESSION",
    "SESSION_INVITATION",
]);

export const outboxes = pgTable("outbox_events", {
    id: uuid().primaryKey().defaultRandom(),
    eventType: text("event_type").notNull(),
    aggregateType: aggregateTypesEnum().notNull(),
    aggregateId: uuid("aggregate_id").notNull(),
    payload: jsonb("payload").notNull(),
    status: outboxStatusEnum().default("PENDING").notNull(),
    attempts: integer("attempts").default(0).notNull(),
    maxAttempts: integer("max_attempts").default(10).notNull(),
    lastError: text("last_error"),
    lockedBy: text("locked_by"),
    lockedAt: timestamp("locked_at"),
    availableAt: timestamp("available_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .$onUpdate(() => new Date())
        .notNull(),
});
