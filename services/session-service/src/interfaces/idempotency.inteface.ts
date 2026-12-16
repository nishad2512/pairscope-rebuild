import { idempotencyKeys } from "@/database/models";
import { IBaseRepository } from "./base.interface";

export type Idempotency = typeof idempotencyKeys.$inferSelect;
export type IdempotencyInsert = typeof idempotencyKeys.$inferInsert;
export type IdempotencyUpdate = Partial<typeof idempotencyKeys.$inferInsert>;

export interface IIdempotencyRepository extends IBaseRepository<
    Idempotency,
    IdempotencyInsert,
    IdempotencyUpdate
> {
    findByKey(
        key: string,
        userId: string,
        operation: string,
    ): Promise<Idempotency | null>;
}
