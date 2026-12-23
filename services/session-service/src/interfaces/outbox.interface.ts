import { outboxes } from "@/database/models";
import { IBaseRepository } from "./base.interface";

export type Outbox = typeof outboxes.$inferSelect;
export type OutboxInsert = typeof outboxes.$inferInsert;
export type OutboxUpdate = Partial<typeof outboxes.$inferInsert>;

export interface IOutboxRepository extends IBaseRepository<
    Outbox,
    OutboxInsert,
    OutboxUpdate
> {}
