import { pgTable, uuid, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { roleEnum } from "./participant.model";
import { sessions } from "./session.model";

export const invitationStatusEnum = pgEnum("invitation_status", [
    "PENDING",
    "ACCEPTED",
    "REVOKED",
    "EXPIRED",
]);

export const invitations = pgTable("session_invitations", {
    id: uuid().primaryKey().defaultRandom(),
    sessionId: uuid()
        .notNull()
        .references(() => sessions.id, { onDelete: "cascade" }),
    invitedBy: uuid().notNull(),
    invitedEmail: text("invited_email"),
    invitedUserId: uuid(),
    tokenHash: text("token_hash").notNull().unique(),
    role: roleEnum().notNull(),
    status: invitationStatusEnum().default("PENDING").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    acceptedAt: timestamp("accepted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .$onUpdate(() => new Date())
        .notNull(),
});
