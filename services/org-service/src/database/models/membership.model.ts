import {
    pgTable,
    pgEnum,
    uuid,
    boolean,
    timestamp,
    uniqueIndex,
} from "drizzle-orm/pg-core";

import { organizations } from "./organization.model";

export const roleEnum = pgEnum("member_role", [
    "OWNER",
    "INTERVIEWER",
    "ADMIN",
]);

export const memberships = pgTable(
    "organization_membership",
    {
        id: uuid().primaryKey().defaultRandom(),
        userId: uuid().notNull(),
        orgId: uuid().notNull().references(() => organizations.id, { onDelete: "cascade" }),
        role: roleEnum().notNull(),
        isActive: boolean().default(true),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("organization_membership_org_user_unique").on(
            table.orgId,
            table.userId,
        ),
    ],
);
