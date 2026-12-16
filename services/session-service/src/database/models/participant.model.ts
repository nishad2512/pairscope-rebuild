import {
    pgTable,
    uuid,
    text,
    pgEnum,
    timestamp,
    unique,
} from "drizzle-orm/pg-core";

import { sessions } from "./session.model";

export const roleEnum = pgEnum("participant_role", [
    "INTERVIEWER",
    "CANDIDATE",
    "COLLABORATOR",
    "OBSERVER",
    "OWNER",
]);

export const participants = pgTable(
    "session_participants",
    {
        id: uuid().primaryKey().defaultRandom(),
        sessionId: uuid()
            .notNull()
            .references(() => sessions.id, { onDelete: "cascade" }),
        userId: uuid(),
        displayName: text("display_name").notNull(),
        role: roleEnum().notNull(),
        invitationId: uuid(),
        joinedAt: timestamp("joined_at"),
        leftAt: timestamp("left_at"),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        unique("unique_session_participant").on(table.sessionId, table.userId),
    ],
);
